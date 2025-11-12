using Meros.Project;
using Signum.Eval;

namespace Meros.Tasks;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class DynamicTaskScriptEntity : Entity
{
    [StringLengthValidator(Min = 3, Max = 100)]
    public string Name { get; set; }

    public int Order { get; set; }

    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    [BindParent]
    public DynamicTaskScriptEval Eval { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class DynamicTaskScriptOperation
{
    public static readonly ExecuteSymbol<DynamicTaskScriptEntity> Save;
    public static readonly DeleteSymbol<DynamicTaskScriptEntity> Delete;
}

public class DynamicTaskScriptEval : EvalEmbedded<IDynamicTaskScript>
{
    protected override CompilationResult Compile()
    {
        var script = this.Script.Trim();
        script = script.Contains(';') ? script : ("return " + script + ";");
        return Compile(EvalLogic.GetCoreMetadataReferences()
            .Concat(EvalLogic.GetMetadataReferences()), EvalLogic.GetUsingNamespaces() +
@"
namespace Agile360.Working
{
class TaskScript : Agile360.Working.IDynamicTaskScript
{
    public void Execute(TaskEntity task, OperationSymbol operation, object?[]? args)
    {
        " + script + @"
    }
}                   
}");
    }
}

public interface IDynamicTaskScript
{
    void Execute(TaskEntity task, OperationSymbol operation, object?[]? args);
}
