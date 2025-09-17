using Meros.Project;

namespace Meros.Portfolio;

public static class PortfolioApprovalLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PortfolioApprovalEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Date,
                    e.State
                });

            PortfolioApprovalGraph.Register();
        }
    }

    public class PortfolioApprovalGraph : Graph<PortfolioApprovalEntity, PortfolioApprovalState>
    {
        public static void Register()
        {
            GetState = f => f.State;

            new Execute(PortfolioApprovalOperation.Save)
            {
                FromStates = { PortfolioApprovalState.Open },
                ToStates = { PortfolioApprovalState.Open },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Execute(PortfolioApprovalOperation.FinishApproval)
            {
                FromStates = { PortfolioApprovalState.Open },
                ToStates = { PortfolioApprovalState.Finished},

                CanExecute = e => e.InitiationRequests.Count == 0 ? PortfolioApprovalMessage.InitiationRequestsListIsEmpty.NiceToString() : 
                    e.InitiationRequests.Any(p => p.InitiationRequest.Model != null && ((ProjectInitiationRequestLiteModel)p.InitiationRequest.Model).State == ProjectInitiationRequestState.EvaluationFinished) ? 
                        PortfolioApprovalMessage.AllInitiationRequestsShouldBeApprovedDeclinedOrSuspended.NiceToString() : null,
                
                Execute = (e, _) => 
                { 
                    e.State = PortfolioApprovalState.Finished;
                },
            }.Register();

            new Delete(PortfolioApprovalOperation.Delete)
            {
                FromStates = { PortfolioApprovalState.Open },
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
