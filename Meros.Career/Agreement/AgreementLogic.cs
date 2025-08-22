using Signum.Authorization;
using Signum.Files;
using Signum.Processes;
using Signum.Scheduler;
using Aspose.Words;
using Aspose.Words.Saving;
using System.IO;

namespace Meros.Career.Agreement;

public static class AgreementLogic
{

    [AutoExpressionField]
    public static AgreementEntity? Next(this AgreementEntity e) => As.Expression(() => Database.Query<AgreementEntity>().Where(p => p.Previous.Is(e)).SingleOrDefault());


    [AutoExpressionField]
    public static IQueryable<AgreementEntity> Agreements(this UserEntity e) =>
        As.Expression(() => Database.Query<AgreementEntity>().Where(a => a.User.Is(e)));


    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm agreementMarkdownFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<AgreementEntity>()
                .WithUniqueIndex(p => new {  p.User }, p => p.State == AgreementState.Active || p.State == AgreementState.Draft)
                .WithExpressionFrom((UserEntity u) => u.Agreements())
                .WithVirtualMList(e => e.Targets, t => t.Agreement)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.AgreedOn,
                    e.State
                });

            QueryLogic.Expressions.Register((AgreementEntity p) => p.Next(), AgreementMessage.Next);

            FileTypeLogic.Register(AgreementFileType.MarkdownFileType, agreementMarkdownFolder);
            SimpleTaskLogic.Register(AgreementTask.AgreementCreateMarkdownFile, (ScheduledTaskContext ctx) =>
            {
                var pkg = new PackageEntity();

                var agreements = Database.Query<AgreementEntity>().Where(c => c.Document == null ).ToList();
                
                pkg.CreateLines(agreements);

                return ProcessLogic.Create(AgreementProcessAlgorithm.AgreementCreateMarkdownFile, pkg).Execute(ProcessOperation.Execute).ToLite();
            });
            ProcessLogic.Register(AgreementProcessAlgorithm.AgreementCreateMarkdownFile, new AgreementMarkdownAlgorithm());

            AgreementGraph.Register();

            sb.Include<AgreementTargetEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Type,
                      e.Deadline,
                      e.Completed
                  });
        }
    }

    public class AgreementMarkdownAlgorithm : IProcessAlgorithm
    {
        public virtual void Execute(ExecutingProcess executingProcess)
        {
            PackageEntity package = (PackageEntity)executingProcess.Data!;

            var args = package.GetOperationArgs();

            executingProcess.ForEachLine(package.Lines().Where(a => a.FinishTime == null), line =>
            {
                var contract = (AgreementEntity)line.Target;
                contract.Execute(AgreementOperation.CreateDocument);

                line.FinishTime = Clock.Now;
                line.Save();
            });
        }
    }

}


public class AgreementGraph : Graph<AgreementEntity, AgreementState>
{
    public static void Register()
    {
        GetState = p => p.State;

        new ConstructFrom<UserEntity>(AgreementOperation.CreateAgreementFromUser)
        {
            ToStates = { AgreementState.Draft },
            Construct = (u, _) =>
            {
                var last = u.Agreements().MaxBy(p => p.AgreedOn);
                if (last != null)
                    return last.ConstructFrom(AgreementOperation.CreateNext);

                return new AgreementEntity
                {
                    User = u.ToLite(),
                    AgreedOn = Clock.Today,
                    State = AgreementState.Draft,
                };
            },
        }.Register();

        new ConstructFrom<AgreementEntity>(AgreementOperation.CreateNext)
        {

            ToStates = { AgreementState.Draft },
            CanConstruct = e => e.Next() != null ? AgreementMessage.ThisPlanIsNotTheLastPlan.NiceToString() :
            e.State != AgreementState.Closed ? "This plan should be closed first": 
            null,
            Construct = (e, _) => new AgreementEntity
            {
                User = e.User,
                AgreedOn = Clock.Today,
                Previous = e.ToLite(),
                Targets = e.Targets.Where(t => !t.Completed).Select(t => t.Clone()).ToMList(),
                State = AgreementState.Draft,
            },
        }.Register();

        new Execute(AgreementOperation.CreateDocument)
        {
            FromStates = { AgreementState.Draft, AgreementState.Active },
            ToStates = { AgreementState.Draft, AgreementState.Active },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => {
                var doc = new Document();
                var builder = new DocumentBuilder(doc);

                builder.Writeln($"# {e.User.ToString()} ({e.AgreedOn})");
                builder.Writeln();
                
                e.Targets.ForEach(t =>
                {
                    var deadline = t.Deadline;
                    switch (t.Type)
                    {
                        case AgreementTargetType.Certificate:
                            var cert = t.Certificate!.Retrieve();
                            var certName = cert.Name;
                            var certIssuer = cert.Issuer;
                            CreateMarkdownContent(builder, $"{AgreementTargetType.Certificate.NiceToString()}: {certName}", [$"Deadline: {deadline}", certIssuer!]);
                            break;
                        case AgreementTargetType.Training:
                            var training = t.Training!.Retrieve();
                            var trainingName = training.Name;
                            var trainingIssuer = training.Issuer;
                            CreateMarkdownContent(builder, $"{AgreementTargetType.Training.NiceToString()}: {trainingName}", [$"Deadline: {deadline}", trainingIssuer!]);
                            break;
                        case AgreementTargetType.Learning:
                        case AgreementTargetType.Experience:
                            var skillLevels = t.SkillLevels;
                            var type = t.Type.NiceToString();
                            skillLevels.ForEach(s =>
                            {
                                var skillLevel = s.Level;
                                var skillName = s.Skill.Name;
                                var skillDesc = s.Skill.Description;
                                var skillLevelDesc = s.Skill.LevelDescriptions.Where(sl => sl.Level == skillLevel).Select(sl => sl.Description).ToString();
                                CreateMarkdownContent(builder, $"{type}: {skillName} ({skillLevel})", [$"Deadline: {deadline}", "Skill Description:", skillDesc!, "Skill Level Description:", skillLevelDesc!]);
                            });
                            break;
                        case AgreementTargetType.Text:
                            var text = t.Text;
                            CreateMarkdownContent(builder, "Personal Agreement:", [$"Deadline: {deadline}", text!]);
                            break;
                        default:
                            break;
                    }
                });

                using (MemoryStream ms = new())
                {
                    doc.Save(ms, SaveFormat.Markdown);
                    byte[] bytes = ms.ToArray();
                    e.Document = new FilePathEmbedded(AgreementFileType.MarkdownFileType, $"agreement.{e.User.ToString()}.md", bytes);
                }


            },
        }.Register();

        new Execute(AgreementOperation.Save)
        {
            FromStates = { AgreementState.Draft, AgreementState.Closed },
            ToStates = { AgreementState.Draft, AgreementState.Closed },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Execute(AgreementOperation.Activate)
        {
            FromStates = { AgreementState.Draft },
            ToStates = { AgreementState.Active },
            Execute = (e, _) =>
            {
                e.State = AgreementState.Active;
            },
        }.Register();

        new Execute(AgreementOperation.Reject)
        {
            FromStates = { AgreementState.Draft },
            ToStates = { AgreementState.Rejected },
            Execute = (e, _) =>
            {
                e.State = AgreementState.Rejected;
            },
        }.Register();

        new Execute(AgreementOperation.BackToDraft)
        {
            FromStates = { AgreementState.Active },
            ToStates = { AgreementState.Draft },
            Execute = (e, _) =>
            {
                e.State = AgreementState.Draft;
            },
        }.Register();


        new Execute(AgreementOperation.Close)
        {
            CanBeModified = true,
            FromStates = { AgreementState.Active },
            ToStates = { AgreementState.Closed },
            Execute = (e, _) =>
            {
                e.State = AgreementState.Closed;
            },
        }.Register();

        new Execute(AgreementOperation.Reopen)
        {
            CanExecute = a => Database.Query<AgreementEntity>().Any(p => p.User.Is(p.User) && p.State != AgreementState.Closed) ? "There is already another non-closed planning" : null,
            FromStates = { AgreementState.Closed },
            ToStates = { AgreementState.Active },
            Execute = (e, _) =>
            {
                e.State = AgreementState.Active;
            },
        }.Register();


        new Delete(AgreementOperation.Delete)
        {
            FromStates = {  AgreementState.Draft, AgreementState.Closed },
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }

    public static void CreateMarkdownContent(DocumentBuilder builder, string Heading, string[] args) 
    {
        builder.Writeln("##" + Heading);
        builder.Writeln();
        foreach (var item in args)
        {
            builder.Writeln(item);
            builder.Writeln();
        }
    }
}
