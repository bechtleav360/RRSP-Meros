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
    public static IQueryable<StakeholderEntity> InternalContacts(this IDomainEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e) && 
            s.ContactGroup == StakeholderContactGroup.Internal));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> CustomerContacts(this IDomainEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e) && 
            s.ContactGroup == StakeholderContactGroup.Customer));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> SupplierContacts(this IDomainEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e) && 
            s.ContactGroup == StakeholderContactGroup.Supplier));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> PartnerContacts(this IDomainEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e) &&
        s.ContactGroup == StakeholderContactGroup.Partner));

    [AutoExpressionField]
    public static bool HasStakeholderAccess(this IDomainEntity domain) => 
        As.Expression(() => StakeholderPermission.AccessToStakeholder.IsAuthorized() || domain.MyMember() != null && 
            domain.MyMember()!.Role!.InDB(r => r.Mixin<DomainRoleStakeholderMixin>().Stakeholder) != AccessLevel.None);

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> Stakeholders(this IDomainEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(a => a.Domain.Is(e)));

    public static void Start(SchemaBuilder sb, Func<Lite<WordTemplateEntity>?> getContactTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        foreach (var type in sb.Schema.FindImplementations((StakeholderEntity e) => e.Domain).Types)
            MixinDeclarations.AssertDeclared(type, typeof(DomainStakeholderMixin));

        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleStakeholderMixin));

        getContactTemplate = getContactTemplateConfig;

        sb.Include<StakeholderEntity>()
            .WithUniqueIndex(e => new {e.Domain, e.Name })
            .WithExpressionFrom((IDomainEntity p) => p.InternalContacts(), StakeholderMessage.InternalContacts.NiceToString)
            .WithExpressionFrom((IDomainEntity p) => p.CustomerContacts(), StakeholderMessage.CustomerContacts.NiceToString)
            .WithExpressionFrom((IDomainEntity p) => p.SupplierContacts(), StakeholderMessage.SupplierContacts.NiceToString)
            .WithExpressionFrom((IDomainEntity p) => p.PartnerContacts(), StakeholderMessage.PartnerContacts.NiceToString)
            .WithExpressionFrom((IDomainEntity p) => p.Stakeholders())
            .WithSave(StakeholderOperation.Save)
            .WithDelete(StakeholderOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.Member,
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

        ProjectLogic.getEmailRecepients += project => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(project) && s.Email.HasText())
                .Select(s => new ProjectEmailRecipientEmbedded
                {
                    Name = s.Name,
                    Email = s.Email!,
                    Source = s.ToLite(),
                }).ToList();            

        QueryLogic.Expressions.Register((IDomainEntity p) => p.HasStakeholderAccess(), StakeholderMessage.HasStakeHolderAccess);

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
            if (e.Member != null)
            {
                e.Name = e.Member.ToString()!;
                e.Email = e.Member is Lite<MemberEntity> ? ((Lite<MemberEntity>)e.Member).InDB(pm => pm.User.Entity.Email) :
                    ((Lite<ExternalMemberEntity>)e.Member).InDB(pm => pm.Email);
            }
        };

        sb.Include<StakeholderTemplateEntity>()
            .WithSave(StakeholderTemplateOperation.Save)
            .WithDelete(StakeholderTemplateOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.Template
            });

        DomainRoleLogic.RegisterDomain<StakeholderEntity>(s => s.Domain, dr => dr.Mixin<DomainRoleStakeholderMixin>().Stakeholder);
        DomainRoleLogic.RegisterDomain<StakeholderLogEntity>(s => s.Stakeholder.Entity.Domain, dr => dr.Mixin<DomainRoleStakeholderMixin>().Stakeholder);
        DomainRoleLogic.RegisterDomain<StakeholderTemplateEntity>(s => s.Domain, dr => dr.Mixin<DomainRoleStakeholderMixin>().Stakeholder);
    }

}
