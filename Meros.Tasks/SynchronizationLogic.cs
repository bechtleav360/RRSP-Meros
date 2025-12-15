using Meros.Project;
using Signum.Authorization;
using Signum.Authorization.AzureAD;
using Signum.Authorization.Rules;
using Signum.Processes;
using Signum.Scheduler;
using System.Collections.Concurrent;
using System.Linq.Expressions;
using System.Text.Json.Serialization;

namespace Meros.Tasks;

public class SyncState
{
    public string? LastAction { get; set; }
    public int TaskPos { get; set; } = -1;
    public int TaskCount { get; set; } = -1;

    [JsonIgnore]
    public CancellationToken CancellationToken => CancellationTokenSource.Token;

    [JsonIgnore]
    public CancellationTokenSource CancellationTokenSource { get; set; }

    public SyncState()
    {
        CancellationTokenSource = new CancellationTokenSource();
    }

    public void SetState(string? lastAction, int taskPos = -1, int taskCount = -1)
    {
        this.LastAction = lastAction;
        this.TaskPos = taskPos;
        this.TaskCount = taskCount;
    }
}

public static class SynchronizationLogic
{
    public static ConcurrentDictionary<Lite<ProjectEntity>, SyncState> CurrentSyncs = new ConcurrentDictionary<Lite<ProjectEntity>, SyncState>();


    [AutoExpressionField]
    public static IQueryable<SynchronizationEntity> Synchronizations(this ProjectEntity p) =>
    As.Expression(() => Database.Query<SynchronizationEntity>().Where(a => a.Project.Is(p)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(UserEntity), typeof(UserSyncMixin));
        MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(DomainSynchronizationMixin));

        sb.Include<SynchronizationEntity>()
          .WithExpressionFrom((ProjectEntity p) => p.Synchronizations())
          .WithQuery(() => e => new
          {
              Entity = e,
              e.Id,
              e.MaxDate,
              e.TransactionStart,
              e.Project,
              e.NumChanges,
          });

        AccessTokenLogic.RegisterAccessTokenType(AccessTokenTask.TFS);
        AccessTokenLogic.RegisterAccessTokenType(AccessTokenTask.JIRA);
        AccessTokenLogic.RegisterAccessTokenType(AccessTokenTask.GitLab);

        sb.Schema.EntityEvents<ProjectEntity>().PreUnsafeDelete += query =>
        {
            query.SelectMany(a => a.Synchronizations()).UnsafeDelete();
            return null;
        };

        ProcessLogic.Register(DevelopmentProcess.SyncProjects, 
            new PackageConstructFromAlgorithm<ProjectEntity, SynchronizationEntity>(ProjectWorkingOperation.Sync));

        new Graph<SynchronizationEntity>.ConstructFrom<ProjectEntity>(ProjectWorkingOperation.Sync)
        {
            CanConstruct = pro => pro.Mixin<DomainSynchronizationMixin>().SyncIntegration == null ? ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName(() => pro.Mixin<DomainSynchronizationMixin>().SyncIntegration)) : null,
                            
            Construct = (pro, args) =>
            {
                var transactionStart = Clock.Now;

                using (UserHolder.UserSession(AuthLogic.SystemUser!))
                {
                    var minDate =
                        Database.Query<SynchronizationEntity>().Where(a => a.Project.Is(pro)).Max(ti => (DateOnly?)ti.MaxDate) ??
                        new DateOnly(2010, 1, 1);

                    var sync = new SynchronizationEntity()
                    {
                        MaxDate = Clock.Today,
                        TransactionStart = transactionStart,
                        Project = pro.ToLite()
                    };

                    if (pro.Mixin<DomainSynchronizationMixin>().SyncIntegration!.SynchronizationType == ProjectSynchronizationType.TFS)
                    {
                        TFSSynchronizer importer = new TFSSynchronizer(pro.ToLite());
                        sync.NumChanges = importer.SyncTFS(minDate, sync.MaxDate);
                    }
                    else if (pro.Mixin<DomainSynchronizationMixin>().SyncIntegration!.SynchronizationType == ProjectSynchronizationType.JIRA)
                    {
                        JIRASynchronizer importer = new JIRASynchronizer(pro.ToLite());
                        sync.NumChanges = importer.SyncJIRA(minDate, sync.MaxDate);
                    }
                    else if (pro.Mixin<DomainSynchronizationMixin>().SyncIntegration!.SynchronizationType == ProjectSynchronizationType.GITLAB)
                    {
                        GitLabSynchronizer importer = new GitLabSynchronizer(pro.ToLite());
                        sync.NumChanges = importer.SyncGitLab(minDate, sync.MaxDate);
                    }
                    return sync.Save();
                }
            }

        }.Register();

        SimpleTaskLogic.Register(DevelopmentTask.SyncProjects, stc =>
        {
            var toUpdate = (from t in Database.Query<ProjectEntity>()
                            where t.State == DomainState.Active && t.Mixin<DomainSynchronizationMixin>().SyncIntegration != null
                            select t);

            if (toUpdate.IsEmpty())
                return null;

            return ProcessLogic.Create(DevelopmentProcess.SyncProjects, new PackageEntity().CreateLinesQuery(toUpdate)).Execute(ProcessOperation.Execute).ToLite();
        });

        RegisterDomainWithFullSync<SynchronizationEntity>(a => a.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
    }

    public static void RegisterDomainWithFullSync<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel, bool compile = false, PropertyRoute? overridePr = null,
     Func<T, Lite<IDomainEntity>>? getDomainFunc = null)
     where T : Entity
    {
        DomainRoleLogic.RegisterDomain<T>(getDomain, getAccessLevel, compile, overridePr, getDomainFunc);


        RegisterFullSync(getDomain, compile);
    }

    static void RegisterFullSync<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, bool registerCompile) where T : Entity
    {
        if (!MixinDeclarations.IsDeclared(typeof(ProjectEntity), typeof(DomainSynchronizationMixin)))
            return;

        if (registerCompile)
            TypeConditionLogic.Register(SyncCondition.FullSynchronization,
                (T entity) => ((ProjectEntity)getDomain.Evaluate(entity).Entity).Mixin<DomainSynchronizationMixin>().SyncIntegration != null,
                (T entity) => (getDomain.Evaluate(entity) as Lite<ProjectEntity>)?.RetrieveFromCache().Mixin<DomainSynchronizationMixin>().SyncIntegration != null
                );
        else
            TypeConditionLogic.Register(SyncCondition.FullSynchronization,
                (T entity) => ((ProjectEntity)getDomain.Evaluate(entity).Entity).Mixin<DomainSynchronizationMixin>().SyncIntegration != null);
    }

}
