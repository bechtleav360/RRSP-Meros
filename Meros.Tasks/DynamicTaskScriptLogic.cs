using Meros.Project;
using System.Collections.Frozen;

namespace Meros.Tasks;

public static class DynamicTaskScriptLogic
{
    static ResetLazy<FrozenDictionary<Lite<ProjectEntity>, List<DynamicTaskScriptEntity>>> DynamicTaskScripts = null!;

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<DynamicTaskScriptEntity>()
                .WithUniqueIndex(a => new { a.Project, a.Order })
                .WithUniqueIndex(a => new { a.Project, a.Name })
                .WithSave(DynamicTaskScriptOperation.Save)
                .WithDelete(DynamicTaskScriptOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    Script = e.Eval.Script.Etc(100),
                    e.Project,
                });

            DynamicTaskScripts = sb.GlobalLazy(() => Database.Query<DynamicTaskScriptEntity>().GroupToFrozenDictionary(a => a.Project), 
                new InvalidateWith(typeof(DynamicTaskScriptEntity)));
        }
    }

    public static TaskEntity ExecuteDynamicScripts(this TaskEntity task, OperationSymbol operation, params object?[] args)
    {
        foreach (var item in DynamicTaskScripts.Value.TryGetC(task.Project).EmptyIfNull())
        {
            item.Eval.Algorithm.Execute(task, operation, args);
        }

        return task;
    }
}
