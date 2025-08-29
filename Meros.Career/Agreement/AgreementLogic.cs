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

            PermissionLogic.RegisterTypes(typeof(AgreementPermission));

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

    public static void GenerateAgreementDocuments(AgreementEntity agreement)
    {
        void CreateMarkdownContent(StringBuilder sb, string heading, bool completed, IEnumerable<string> args)
        {
            sb.AppendLine($"## {heading}");
            sb.AppendLine();
            sb.AppendLine($"{(completed ? "- [x]" : "- [ ]")} Abgeschlossen");
            sb.AppendLine();

            foreach (var item in args)
            {
                sb.AppendLine(item);
                sb.AppendLine();
            }
        }

        using (OperationLogic.AllowSave<AgreementEntity>())
        using (Transaction tr = new Transaction())
        {
            var sb = new StringBuilder();

            sb.AppendLine($"# {agreement.User} ({agreement.AgreedOn})");
            sb.AppendLine();

            agreement.Targets.ForEach(t =>
            {
                var deadline = t.Deadline;

                switch (t.Type)
                {
                    case AgreementTargetType.Certificate:
                        var cert = t.Certificate!.Retrieve();
                        CreateMarkdownContent(sb, $"{AgreementTargetType.Certificate.NiceToString()}: {cert.Name}",t.Completed, [$"Deadline: {deadline}", cert.Issuer!]);
                        break;

                    case AgreementTargetType.Training:
                        var training = t.Training!.Retrieve();
                        CreateMarkdownContent(sb, $"{AgreementTargetType.Training.NiceToString()}: {training.Name}",t.Completed, [$"Deadline: {deadline}", training.Issuer!]);
                        break;

                    case AgreementTargetType.Learning:
                    case AgreementTargetType.Experience:
                        t.SkillLevels.ForEach(s =>
                        {
                            var skill = s.Skill;
                            var skillLevel = s.Level;
                            var priorSkillLevel = skillLevel == 0 ? 0 : skillLevel - 1;
                            var skillLevelDesc = skill.LevelDescriptions
                                .FirstOrDefault(sl => sl.Level == skillLevel)?.Description ?? "";

                            CreateMarkdownContent(sb,$"{t.Type.NiceToString()}: {skill.Name} ({priorSkillLevel}->{skillLevel})",t.Completed, [$"Deadline: {deadline}", "Skill Description:", skill.Description ?? "", "Skill Level Description:", skillLevelDesc]);
                        });
                        break;

                    case AgreementTargetType.Text:
                        CreateMarkdownContent(sb, "Personal Agreement:",t.Completed, [$"Deadline: {deadline}", t.Text!]);
                        break;
                }
            });

            agreement.Document = new FilePathEmbedded(AgreementFileType.MarkdownFileType, $"agreement.{agreement.User}.md", Encoding.UTF8.GetBytes(sb.ToString())).SaveFile();
            agreement.Save();

            tr.Commit();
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
            FromStates = { AgreementState.Draft, AgreementState.Rejected },
            ToStates = { AgreementState.Active },
            Execute = (e, _) =>
            {
                e.State = AgreementState.Active;
                AgreementLogic.GenerateAgreementDocuments(e);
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
}
