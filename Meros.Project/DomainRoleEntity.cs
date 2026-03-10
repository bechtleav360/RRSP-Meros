using Meros.Project.Orders;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.UserAssets;
using Signum.Utilities;
using System.Collections.Specialized;
using System.Diagnostics.CodeAnalysis;
using System.Linq.Expressions;
using System.Runtime.CompilerServices;
using System.Xml.Linq;

namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class DomainRoleEntity : Entity, IUserAssetEntity
{
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    public Lite<RoleEntity> MinimumUserRole { get; set; }

    public DomainLevel Level { get; set; }
    public Lite<IDomainEntity>? OnlyFor { get; set; }

    [UniqueIndex]
    public Guid Guid { get; set; } = Guid.NewGuid();


    MList<DomainRoleTypeEmbedded> types = []; 

    [NoRepeatValidator, BindParent]
    public MList<DomainRoleTypeEmbedded> Types
    {
        get { return this.Get(types); }
        set
        {
            if (this.Set(ref types, value))
                typeAccessLevels?.Reset();
        }
    }

    [Ignore]
    ResetLazy<Dictionary<Type, AccessLevel>>? typeAccessLevels;

    ResetLazy<Dictionary<Type, AccessLevel>> TypeAccessLevels => typeAccessLevels ??= new ResetLazy<Dictionary<Type, AccessLevel>>(
        () => Types.ToDictionary(t => t.EntityType.Retrieve().ToType(), t => t.AccessLevel));

    protected override void ChildCollectionChanged(object? sender, NotifyCollectionChangedEventArgs args)
    {
        if (sender == Types)
            typeAccessLevels?.Reset();

        base.ChildCollectionChanged(sender, args);
    }

    protected override void ChildPropertyChanged(object sender, PropertyChangedEventArgs e)
    {
        if (sender is DomainRoleTypeEmbedded)
            typeAccessLevels?.Reset();

        base.ChildPropertyChanged(sender, e);
    }



    static Expression<Func<DomainRoleEntity, Type, AccessLevel?>> GetAccessLevelExpression =
        (d, type) => (AccessLevel?)d.Types.SingleOrDefaultEx(a => a.EntityType.Is(type.ToTypeEntity()))!.AccessLevel;
    [ExpressionField("GetAccessLevelExpression")]
    public AccessLevel? GetAccessLevel(Type type) => TypeAccessLevels.Value.TryGetS(type);

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    public XElement ToXml(IToXmlContext ctx)
    {
        return new XElement("DomainRole",
            new XAttribute("Guid", Guid),
            new XAttribute("Name", Name),
            MinimumUserRole == null ? null : new XAttribute("MinimumUserRole", MinimumUserRole.KeyLong()),
            new XAttribute("Level", Level),
            OnlyFor == null ? null : new XAttribute("OnlyFor", OnlyFor.KeyLong()),
            Types.IsNullOrEmpty() ? null : new XElement("Types", Types.Select(t => new XElement("Type",
                new XAttribute("EntityType", ctx.RetrieveLite(t.EntityType).CleanName),
                new XAttribute("AccessLevel", t.AccessLevel))).ToList()));
    }

    public void FromXml(XElement element, IFromXmlContext ctx)
    {
        Name = element.Attribute("Name")!.Value;
        MinimumUserRole = element.Attribute("MinimumUserRole")?.Let(a => ctx.ParseLite(a.Value, this, dr => dr.MinimumUserRole))!;
        Level = element.Attribute("Level")!.Value.ToEnum<DomainLevel>();
        OnlyFor = element.Attribute("OnlyFor")?.Let(a => ctx.ParseLite(a.Value, this, dr => dr.OnlyFor))!;
        Types.Synchronize(element.Element("Types")?.Elements().ToList(),
            getKey: t => t.EntityType,
            getElementKey: x => ctx.GetTypeLite(x.Attribute("EntityType")!.Value), (t, x) =>
        {
            t.EntityType = ctx.GetTypeLite(x.Attribute("EntityType")!.Value);
            t.AccessLevel = x.Attribute("AccessLevel")!.Value.ToEnum<AccessLevel>();
        });
    }
}


[AutoInit]
public static class DomainRoleOperation
{
    public static readonly ExecuteSymbol<DomainRoleEntity> Save;
    public static readonly DeleteSymbol<DomainRoleEntity> Delete;
}

public class DomainRoleTypeEmbedded : EmbeddedEntity, IEquatable<DomainRoleTypeEmbedded>
{
    public Lite<TypeEntity> EntityType { get; set; }
    public AccessLevel AccessLevel { get; set; }

    public bool Equals(DomainRoleTypeEmbedded? other) => other != null && EntityType.Is(other.EntityType) && AccessLevel == other.AccessLevel;
    public override bool Equals(object? obj) => Equals(obj as DomainRoleTypeEmbedded);

    public override int GetHashCode() => EntityType.GetHashCode();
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

    public Lite<MemberPositionEntity>? Position { get; set; }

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
            if (domainRole.MinimumUserRole != null)
            {
                var roleLite = User.Retrieve().Role;
                var role = AuthLogic.RolesByLite.Value.GetOrThrow(roleLite);

                if (role.MergeStrategy == MergeStrategy.Intersection && role.InheritsFrom.IsEmpty())
                    return null; // Super user

                var roles = AuthLogic.IndirectlyRelated(roleLite);
                if (roles.Contains(domainRole.MinimumUserRole))
                    return null;

                return DomainRoleMessage._0IsNotCompatibeWithTheRoleFrom11BecauseDoesNotInheritFrom3.NiceToString(domainRole, User, role, domainRole.MinimumUserRole);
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

    public Lite<MemberPositionEntity> Position { get; set; }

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
public class MemberPositionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public DomainLevel? Level { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class MemberPositionOperation
{
    public static readonly ExecuteSymbol<MemberPositionEntity> Save;
    public static readonly DeleteSymbol<MemberPositionEntity> Delete;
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
