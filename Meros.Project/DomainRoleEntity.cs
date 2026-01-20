using Meros.Project.Orders;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Utilities;
using System.Linq.Expressions;

namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class DomainRoleEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<RoleEntity>? MinumumUserRole { get; set; }

    public DomainLevel Level { get; set; }
    public Lite<IDomainEntity>? OnlyFor { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<DomainRoleTypeEmbedded> Types { get; set; } = [];

    static Expression<Func<DomainRoleEntity, Type, AccessLevel?>> GetAccessLevelExpression =
        (d, type) => (AccessLevel?)d.Types.SingleOrDefaultEx(a => a.EntityType.Is(type.ToTypeEntity()))!.AccessLevel;
    [ExpressionField("GetAccessLevelExpression")]
    public AccessLevel? GetAccessLevel(Type type) =>
        (AccessLevel?)this.Types.SingleOrDefaultEx(a => a.EntityType.Is(type.ToTypeEntity()))?.AccessLevel;

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    public string? CompatibleWith<T>(PropertyInfo pi, Expression<Func<T, Lite<IEntity /*IDomainEntity*/>?>> domainReference) 
        where T : Entity
    {
        return CompatibleWith(pi, PropertyRoute.Construct(domainReference).GetImplementations().Types);
    }

    public string? CompatibleWith(PropertyInfo pi, params IEnumerable<Type> types)
    {
        var type = Level switch
        {
            DomainLevel.Portfolio => typeof(PortfolioEntity),
            DomainLevel.Program => typeof(ProgramEntity),
            DomainLevel.Project => typeof(ProjectEntity),
            _ => throw new NotSupportedException()
        };

        if (!types.Contains(type))
        {
            return DomainRoleMessage._0CanNotBeSetFor1.NiceToString(pi.NiceName(), Level.NiceToString());
        }

        return null;
    }
}


[AutoInit]
public static class DomainRoleOperation
{
    public static readonly ExecuteSymbol<DomainRoleEntity> Save;
    public static readonly DeleteSymbol<DomainRoleEntity> Delete;
}

public class DomainRoleTypeEmbedded : EmbeddedEntity
{
    public Lite<TypeEntity> EntityType { get; set; }
    public AccessLevel AccessLevel { get; set; }
}

public interface IDomainMember : IEntity
{
    Lite<CompanyEntity>? Company { get; }
    string? Abbreviation { get; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class MemberEntity : Entity, IDomainMember
{
    public Lite<UserEntity> User { get; set; }
    public Lite<IDomainEntity> Domain { get; set; }
    public Lite<DomainRoleEntity> Role { get; set; }
    public bool Deleted { get; set; }


    [StringLengthValidator(Max = 100)]
    public string? Abbreviation { get; set; }

    public Lite<CompanyEntity>? Company { get; set; }

    public Lite<ProjectPositionEntity>? Position { get; set; }

    public bool OnlyForAccess { get; set; }

    [Description("Don't delete on Sync")]
    public bool DontDeleteOnSync { get; set; }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(Domain) || pi.Name == nameof(User))
            return !this.IsNew;

     

        return base.IsPropertyReadonly(pi);
    }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Role) && this.Role != null && User != null)
        {
            var domainRole = this.Role.RetrieveFromCache();
            if (domainRole.MinumumUserRole != null)
            {
                var roleLite = User.Retrieve().Role;
                var role = AuthLogic.RolesByLite.Value.GetOrThrow(roleLite);

                if (role.MergeStrategy == MergeStrategy.Intersection && role.InheritsFrom.IsEmpty())
                    return null; // Super user

                var roles = AuthLogic.IndirectlyRelated(roleLite);
                if (roles.Contains(domainRole.MinumumUserRole))
                    return null;

                return DomainRoleMessage._0IsNotCompatibeWithTheRoleFrom11BecauseDoesNotInheritFrom3.NiceToString(domainRole, User, role, domainRole.MinumumUserRole);
            }
        }

        return base.PropertyValidation(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {Domain} - {Role}");
}

[AutoInit]
public static class MemberOperation
{
    public static readonly ConstructSymbol<MemberEntity>.From<MemberEntity> CopyToAnotherProject;
    public static readonly ExecuteSymbol<MemberEntity> Save;
    public static readonly DeleteSymbol<MemberEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ExternalMemberEntity : Entity, IDomainMember
{
    public Lite<IDomainEntity> Domain { get; set; }

    [StringLengthValidator(Max = 100)]
    public string FirstName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string LastName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Abbreviation { get; set; }

    [StringLengthValidator(Max = 100), EMailValidatorAttribute]
    public string? Email { get; set; }

    public Lite<CompanyEntity> Company { get; set; }

    public Lite<ProjectPositionEntity> Position { get; set; }

    public bool ImplicitlyAddedAsParticipant { get; set; }

    public bool Deleted { get; set; }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(Domain))
            return !this.IsNew;

        return base.IsPropertyReadonly(pi);
    }

    [AutoExpressionField]
    public bool SimilarTo(ExternalMemberEntity entity) => As.Expression(() => entity.FirstName == FirstName && entity.LastName == LastName);

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{FirstName} {LastName}");
}

[AutoInit]
public static class ExternalProjectMemberOperation
{
    public static readonly ConstructSymbol<ExternalMemberEntity>.From<ExternalMemberEntity> CopyToAnotherProject;
    public static readonly ExecuteSymbol<ExternalMemberEntity> Save;
    public static readonly DeleteSymbol<ExternalMemberEntity> Delete;
}


public enum DomainLevel
{
    Project,
    Program,
    Portfolio,
}

public enum AccessLevel
{
    Read,
    Write,
    Admin,
}

public enum DomainRoleMessage
{
    ModulesAccessLevel,
    Domains,
    DomainMembers,
    Users,
    MyDomainMember,
    [Description("{0} can not be set for {1}")]
    _0CanNotBeSetFor1,
    [Description("'{0}' is not compatible with the role from '{1}' ('{2}') because does not inherit from '{3}'")]
    _0IsNotCompatibeWithTheRoleFrom11BecauseDoesNotInheritFrom3,
    Parent,
    Children,
    [Description("Not supported for {0}")]
    NotSupportedFor0,
    [Description("Affects: {0}")]
    Affects0,
    ReportingParents,
    NotDefined,
    ManagerOrResponsible,
    AccessLevelLegend,
    [Description("Are you sure, you want to set access level of all containing entities to {0}")]
    AreYouSureYouWantToSetAccessLevelOfAllContainingEntitiesTo0,
    ConfirmChangeAccessLevel,
}

public class MissingMembersModel : ModelEntity
{
    public MList<Lite<MemberEntity>> Members { get; set; } = new MList<Lite<MemberEntity>>();

    public MList<Lite<ExternalMemberEntity>> ExternalMembers { get; set; } = new MList<Lite<ExternalMemberEntity>>();
}

public class ProjectEmailRecipientEmbedded : EmbeddedEntity
{
    public string Name { get; set; }

    public string Email { get; set; }

    public bool Selected { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<Entity> Source { get; set; }
}

public class StakeholderEmailRecipientsModel : ModelEntity
{
    public Lite<IDomainEntity> Domain { get; set; }

    public MList<ProjectEmailRecipientEmbedded> Stakeholders { get; set; } = new MList<ProjectEmailRecipientEmbedded>();

    public string AccessToken { get; set; }
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class ProjectPositionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectPositionOperation
{
    public static readonly ExecuteSymbol<ProjectPositionEntity> Save;
    public static readonly DeleteSymbol<ProjectPositionEntity> Delete;
}

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class CompanyEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CompanyOperation
{
    public static readonly ExecuteSymbol<CompanyEntity> Save;
    public static readonly DeleteSymbol<CompanyEntity> Delete;
}

[AutoInit]
public static class DomainCondition
{
    public static TypeConditionSymbol ByParentDomain;
    public static TypeConditionSymbol ByChildrenDomain;
    public static TypeConditionSymbol Domain_Read;
    public static TypeConditionSymbol Domain_Write;
    public static TypeConditionSymbol Domain_Admin;
}
