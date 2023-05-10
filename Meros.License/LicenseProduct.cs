using Agile360.Working;
using Signum.Authorization;

namespace Agile360.License;

[EntityKind(EntityKind.Part, EntityData.Transactional)]
public class LicenseProductEntity : Entity
{
    [NotNullValidator(Disabled = true)]
    public Lite<LicenseEntity> License { get; set; }

    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 0)]
    public int Quantity { get; set; } = 0;

    [NoRepeatValidator]
    public MList<LicensekeyForUserEmbedded> LicensekeyForUsers { get; set; } = new MList<LicensekeyForUserEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectEntity>> Projects { get; set; } = new MList<Lite<ProjectEntity>>();

    [URLValidator(absolute: true), StringLengthValidator(Max = 300)]
    public string? Link { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class LicensekeyForUserEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> User { get; set; }

    public string Licensekey { get; set; }
}
