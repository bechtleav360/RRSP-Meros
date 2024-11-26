using Meros.Project;
using Signum.Authorization;
using Signum.Mailing;
using Signum.Word;

namespace Meros.Stakeholder;

public static class StakeholderLogic
{
    static Func<Lite<WordTemplateEntity>?> getContactTemplate = null!;
    public static Lite<WordTemplateEntity>? ContactTemplate
    {
        get { return getContactTemplate(); }
    }

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> BechtleContacts(this ProjectEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Bechtle));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> CustomerContacts(this ProjectEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Customer));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> SupplierContacts(this ProjectEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Supplier));

    [AutoExpressionField]
    public static bool HasStakeholderAccess(this ProjectEntity proj) => As.Expression(() =>
        StakeholderPermission.AccessToStakeholder.IsAuthorized() || proj.MyProjectMember() != null && proj.MyProjectMember()!.ProjectAccess == ProjectAccessType.Admin);

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> Stakeholders(this ProjectEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(a => a.Project.Is(e)));

    public static void Start(SchemaBuilder sb, Func<Lite<WordTemplateEntity>?> getContactTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectStakeholderMixin));

            getContactTemplate = getContactTemplateConfig;

            sb.Include<StakeholderEntity>()
                .WithUniqueIndex(e => new {e.Project, e.Name })
                .WithExpressionFrom((ProjectEntity p) => p.BechtleContacts(), StakeholderMessage.BechtleContacts.NiceToString)
                .WithExpressionFrom((ProjectEntity p) => p.CustomerContacts(), StakeholderMessage.CustomerContacts.NiceToString)
                .WithExpressionFrom((ProjectEntity p) => p.SupplierContacts(), StakeholderMessage.SupplierContacts.NiceToString)
                .WithExpressionFrom((ProjectEntity p) => p.Stakeholders())
                .WithSave(StakeholderOperation.Save)
                .WithDelete(StakeholderOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.ProjectMember,
                    e.Name,
                    e.Role,
                    e.PreferredCommunicationType,
                    e.Email,
                    e.Email2,
                    e.Phone,
                    e.ContactGroup,
                    e.DegreeOfAffectedness,
                    e.TypeOfAffectedness,
                    e.DegreeOfInfluenceOrPower,
                    e.PotentialForConflict,
                    e.Expectations,
                    e.BehavioralStrategy,
                    e.Responsible,
                });

            ProjectLogic.getEmailRecepients += project => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(project) && s.Email.HasText())
                    .Select(s => new ProjectEmailRecipientEmbedded
                    {
                        Name = s.Name,
                        Email = s.Email!,
                        Source = s.ToLite(),
                    }).ToList();            

            QueryLogic.Expressions.Register((ProjectEntity p) => p.HasStakeholderAccess(), StakeholderMessage.HasStakeHolderAccess);

            sb.Include<StakeholderLogEntity>()
                .WithSave(StakeholderLogOperation.Save)
                .WithDelete(StakeholderLogOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Stakeholder,
                    e.Date,
                    e.Comment,
                });

            new Graph<StakeholderLogEntity>.Construct(StakeholderLogOperation.Create)
            {
                Construct = (args) => {
                    return new StakeholderLogEntity
                    {
                        Date = Clock.Now.ToDateOnly()
                    };
                }
            }.Register();

            PermissionLogic.RegisterTypes(typeof(StakeholderPermission));
            
            sb.Schema.EntityEvents<StakeholderEntity>().Saving += e =>
            {
                if (e.ProjectMember != null)
                {
                    e.Name = e.ProjectMember.ToString()!;
                    e.Email = e.ProjectMember is Lite<ProjectMemberEntity> ? ((Lite<ProjectMemberEntity>)e.ProjectMember).InDB(pm => pm.User.Entity.Email) :
                        ((Lite<ExternalProjectMemberEntity>)e.ProjectMember).InDB(pm => pm.Email);
                }
            };
            
            sb.Include<ProjectStakeholderTemplateEntity>()
                .WithSave(ProjectStakeholderTemplateOperation.Save)
                .WithDelete(ProjectStakeholderTemplateOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.Template
                });
        }
    }
}
