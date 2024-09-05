using Signum.Authorization;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RoleAssignmentEntity : Entity
{
    public DateTime CreationDate { get; private set; } = Clock.Now;
    
    public Lite<UserEntity> User { get; set; }

    public Lite<RoleDefinitionEntity> Role { get; set; }

    [ImplementedBy(typeof(PracticeEntity), typeof(OrganizationalUnitEntity))]
    public Lite<Entity>? Scope { get; set; }

    public RoleAssignmentStatus Status { get; set; }

    public DateOnly? FromDate { get; set; }
    public DateOnly? ToDate { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? LetterOfApplication { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} {Role} {Status}");

    static StateValidator<RoleAssignmentEntity, RoleAssignmentStatus> stateValidator = new StateValidator<RoleAssignmentEntity, RoleAssignmentStatus>
        (a => a.Status,              a => a.FromDate, a => a.ToDate)
    {
        { RoleAssignmentStatus.Interested, false,        false},
        { RoleAssignmentStatus.Assigned,   true,         null},
        { RoleAssignmentStatus.Rejected,   null,         null},
        { RoleAssignmentStatus.Finished,   true,         true},
    };

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Scope) && Role != null)
        {
            var scope = Role.InDB(a => a.Scope);

            switch (scope)
            {
                case RoleDefinitionScope.AVS:
                    if (Scope != null)
                        return ValidationMessage._0ShouldBeNull.NiceToString(pi.NiceName());
                    break;
                case RoleDefinitionScope.OrganizationalUnit:
                    if (Scope is not Lite<OrganizationalUnitEntity>)
                        return ValidationMessage._0ShouldBeOfType1.NiceToString(pi.NiceName(), typeof(OrganizationalUnitEntity).NiceName());
                    break;
                case RoleDefinitionScope.Practice:
                    if (Scope is not Lite<PracticeEntity>)
                        return ValidationMessage._0ShouldBeOfType1.NiceToString(pi.NiceName(), typeof(PracticeEntity).NiceName());
                    break;
                default:
                    break;
            }



        }

        return stateValidator.Validate(this, pi) ?? base.PropertyValidation(pi);
    }
}


[AutoInit]
public static class RoleAssignmentOperation
{
    public static readonly ExecuteSymbol<RoleAssignmentEntity> Save;
    public static readonly DeleteSymbol<RoleAssignmentEntity> Delete;
}

public enum RoleAssignmentStatus
{
    Interested,
    Assigned,
    Rejected,
    Finished,
}
