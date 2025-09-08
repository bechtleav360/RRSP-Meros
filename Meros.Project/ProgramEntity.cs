using Signum.Authorization;

namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProgramEntity : Entity, IDomainEntity
{
    [UniqueIndex]
    [StringLengthValidator(Min = 3, Max = 100)]
    public string Name { get; set; }

    public Lite<UserEntity>? Manager { get; set; }
    
    public Lite<PortfolioEntity>? Portfolio { get; set; }

    public decimal AverageDailyRate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProgramOperation
{
    public static readonly ExecuteSymbol<ProgramEntity> Save;
    public static readonly DeleteSymbol<ProgramEntity> Delete;
}

public class ProjectProgramMixin : MixinEntity
{
    ProjectProgramMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<ProgramEntity>? Program { get; set; }
}
