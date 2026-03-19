using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.Financials;
[EntityKind(EntityKind.String, EntityData.Master)]
public class CameralisticAllocationEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CameralisticAllocationOperation
{
    public static readonly ExecuteSymbol<CameralisticAllocationEntity> Save;
    public static readonly DeleteSymbol<CameralisticAllocationEntity> Delete;
}
