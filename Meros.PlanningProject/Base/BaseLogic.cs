using Meros.PlanningProject.PSC;
using Meros.Project;
using Signum.Engine.Sync;

namespace Meros.PlanningProject.Base;

public static class BaseLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<ProjectTeamEntity>()
            .WithSave(ProjectTeamOperation.Save)
            .WithDelete(ProjectTeamOperation.Delete)
            .WithUniqueIndex(e => new { e.Project, e.Name })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Project
            });

        sb.Include<PlanningRoleEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.CapacityPerWeek,
                e.Allocated,
                e.Unallocated,
                e.Project
            });

        sb.Include<DefaultWeeklyProjectPlanEntity>()
            .WithSave(DefaultWeeklyProjectPlanOperation.Save)
            .WithDelete(DefaultWeeklyProjectPlanOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.User,
                e.Project,
                e.Label,
                e.Time
            });

        PlanningRoleGraph.Register();
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<ProjectTeamEntity>(pt => pt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<PlanningRoleEntity>(pr => pr.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<DefaultWeeklyProjectPlanEntity>(pr => pr.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);

    }

    public class PlanningRoleGraph : Graph<PlanningRoleEntity>
    {
        public static void Register()
        {
            new Execute(PlanningRoleOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Execute(PlanningRoleOperation.UpdateDefaultWeeklyPlan)
            {
                Execute = (e, _) =>
                {
                    using (OperationLogic.AllowSave<DefaultWeeklyProjectPlanEntity>())
                    {
                        var users = e.Users.Select(u => u.User).ToList();
                        var roles = Database.Query<PlanningRoleEntity>().Where(pr => pr.Project.Is(e.Project)).ToList();
                        var should = e.Users.Select(u => new DefaultWeeklyProjectPlanEntity { User = u.User, Project = e.Project, Time = roles.SelectMany(r => r.Users).Where(r => r.User.Is(u.User)).Sum(r => r.AllocatedCapacity) * 8 }).ToList();
                        var current = Database.Query<DefaultWeeklyProjectPlanEntity>().Where(pr => users.Contains(pr.User) && pr.Project.Is(e.Project)).ToList();
                        var newEntities = new List<DefaultWeeklyProjectPlanEntity>();
                        Synchronizer.Synchronize(
                              newDictionary: should.ToDictionaryEx(n => n.User),
                              oldDictionary: current.ToDictionaryEx(o => o.User),
                              createNew: (k, n) =>
                              {
                                  newEntities.Add(n);
                              },
                              removeOld: (k, o) => { },
                              merge: (k, n, o) =>
                              {
                                  o.Time = n.Time;

                                  if (GraphExplorer.IsGraphModified(o))
                                  {
                                      o.Save();
                                  }
                              });

                        newEntities.BulkInsert();
                    }
                },
            }.Register();

            new Delete(PlanningRoleOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
