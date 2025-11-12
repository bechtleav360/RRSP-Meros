using Meros.Project;
using System.Collections.Frozen;

namespace Meros.Tasks;

public static class DynamicTaskScriptLogic
{
    static ResetLazy<FrozenDictionary<Lite<IDomainEntity>, List<DynamicTaskScriptEntity>>> DynamicTaskScripts = null!;

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<DynamicTaskScriptEntity>()
            .WithUniqueIndex(a => new { a.Domain, a.Order })
            .WithUniqueIndex(a => new { a.Domain, a.Name })
            .WithSave(DynamicTaskScriptOperation.Save)
            .WithDelete(DynamicTaskScriptOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                Script = e.Eval.Script.Etc(100),
                e.Domain,
            });

        DynamicTaskScripts = sb.GlobalLazy(() => Database.Query<DynamicTaskScriptEntity>().GroupToFrozenDictionary(a => a.Domain), 
            new InvalidateWith(typeof(DynamicTaskScriptEntity)));
    }

    public static TaskEntity ExecuteDynamicScripts(this TaskEntity task, OperationSymbol operation, params object?[] args)
    {
        if (DynamicTaskScripts != null)
        {
            foreach (var item in DynamicTaskScripts.Value.TryGetC(task.Domain).EmptyIfNull())
            {
                item.Eval.Algorithm.Execute(task, operation, args);
            }
        }

        return task;
    }
}
