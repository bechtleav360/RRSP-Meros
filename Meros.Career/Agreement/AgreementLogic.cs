using Aspose.Words;
using Aspose.Words.Saving;
using DocumentFormat.OpenXml.Presentation;
using Microsoft.Graph.Models;
using Signum.Authorization;
using Signum.Files;
using Signum.Processes;
using Signum.Scheduler;
using Signum.Word;
using System.IO;

namespace Meros.Career.Agreement;

public static class AgreementLogic
{

    [AutoExpressionField]
    public static AgreementEntity? Next(this AgreementEntity e) => As.Expression(() => Database.Query<AgreementEntity>().Where(p => p.Previous.Is(e)).SingleOrDefault());


    [AutoExpressionField]
    public static IQueryable<AgreementEntity> Agreements(this UserEntity e) =>
        As.Expression(() => Database.Query<AgreementEntity>().Where(a => a.User.Is(e)));


    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm agreementPDFFolder)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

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
                e.State,
                e.PDFDocument
            });

        QueryLogic.Expressions.Register((AgreementEntity p) => p.Next(), AgreementMessage.Next);

        FileTypeLogic.Register(AgreementFileType.PDFFileType, agreementPDFFolder);
        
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
            e.State != AgreementState.Closed ? AgreementMessage.ThisPlanShouldBeClosedFirst.NiceToString(): 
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
            FromStates = { AgreementState.Draft, AgreementState.Rejected, AgreementState.Closed },
            ToStates = { AgreementState.Draft, AgreementState.Rejected, AgreementState.Closed },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Execute(AgreementOperation.AcceptByTalent)
        {
            FromStates = { AgreementState.AcceptedByPrincipal },
            ToStates = { AgreementState.Active },
            CanExecute = e => e.User.Id == UserEntity.Current.Id ? null : AgreementMessage.OnlyTheTalentCanSetThis.NiceToString(),
            Execute = (e, _) =>
            {
                e.State = AgreementState.Active;

                var model = new AgreementWordModel(e);
                var fileContent = model.CreateReportFileContent();
                e.PDFDocument = new FilePathEmbedded(AgreementFileType.PDFFileType, fileContent.FileName, fileContent.Bytes);
                e.Save();
            },
        }.Register();

        new Execute(AgreementOperation.AcceptByPrincipal)
        {
            FromStates = { AgreementState.Draft, AgreementState.Rejected },
            ToStates = { AgreementState.AcceptedByPrincipal },
            CanExecute = e => {
                var usermixin = Database.Retrieve<UserEntity>(e.User.Id).TryMixin<UserCareerMixin>();
                if (usermixin == null || usermixin.Practice == null)
                    return AgreementMessage.OnlyThePrincipalCanSetThis.NiceToString();
                return Database.Retrieve<PracticeEntity>(usermixin!.Practice!.Id).PrincipalForNotifications?.Id == UserEntity.Current.Id ? null : AgreementMessage.OnlyThePrincipalCanSetThis.NiceToString();
            },
            Execute = (e, _) =>
            {
                e.State = AgreementState.AcceptedByPrincipal;
            },
        }.Register();

        new Execute(AgreementOperation.GeneratePDFDocument)
        {
            FromStates = { AgreementState.Active, AgreementState.Closed },
            ToStates = { AgreementState.Active, AgreementState.Closed },
            CanExecute = e => (e.State == AgreementState.Active || e.State == AgreementState.Closed) ? null : AgreementMessage.YouCannotGeneratePDFsFromAgreementsThatAreNotActiveOrClosed.NiceToString(),
            Execute = (e, _) =>
            {
                var model = new AgreementWordModel(e);
                var fileContent = model.CreateReportFileContent();
                e.PDFDocument = new FilePathEmbedded(AgreementFileType.PDFFileType, fileContent.FileName, fileContent.Bytes);
                e.Save();
            },
        }.Register();

        new Execute(AgreementOperation.Reject)
        {
            FromStates = { AgreementState.AcceptedByPrincipal },
            ToStates = { AgreementState.Rejected },
            Execute = (e, _) =>
            {
                e.State = AgreementState.Rejected;
            },
        }.Register();

        new Execute(AgreementOperation.BackToDraft)
        {
            FromStates = { AgreementState.Active, AgreementState.AcceptedByPrincipal },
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
