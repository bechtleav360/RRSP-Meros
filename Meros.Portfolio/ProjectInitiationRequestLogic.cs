using Signum.Word;

namespace Meros.Portfolio;

public static class ProjectInitiationRequestLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectInitiationRequestEntity>()
                .WithSave(ProjectInitiationRequestOperation.Save)
                .WithDelete(ProjectInitiationRequestOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ProjectTitle,
                    e.Initiator,
                    e.State,
                    e.DateOfRequest,
                });

            WordModelLogic.RegisterWordModel<ProjectInitiationRequestWordModel>(null);
        }
    }
}

public class ProjectInitiationRequestWordModel : WordModel<ProjectInitiationRequestEntity>
{
    public ProjectInitiationRequestWordModel(ProjectInitiationRequestEntity entity) : base(entity)
    {
    }
}


public class ProjectInitiationRequestGraph : Graph<ProjectInitiationRequestEntity, ProjectInitiationRequestState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new Execute(ProjectInitiationRequestOperation.Save)
        {
            FromStates = { ProjectInitiationRequestState.Draft, ProjectInitiationRequestState.Rejected },
            ToStates = { ProjectInitiationRequestState.Draft },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.Request)
        {
            FromStates = { ProjectInitiationRequestState.Draft },
            ToStates = { ProjectInitiationRequestState.Requested},
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Requested;
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.Approve)
        {
            FromStates = { ProjectInitiationRequestState.Requested},
            ToStates = { ProjectInitiationRequestState.Approved},
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Approved;
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.Reject)
        {
            FromStates = { ProjectInitiationRequestState.Requested },
            ToStates = { ProjectInitiationRequestState.Rejected},
            Execute = (e, args) =>
            {
                var rejectCause = args.GetArg<string>();
                e.RejectReason = rejectCause;
                e.State = ProjectInitiationRequestState.Rejected;
            },
        }.Register();

        new Delete(ProjectInitiationRequestOperation.Delete)
        {
            FromStates = { ProjectInitiationRequestState.Draft },
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
