using Meros.PlanningProject.WorkPackage;
using Meros.Project;
using Meros.Protocol;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PlanningProject.TaskManagement;

public class ProtocolPointTypeTaskMixin : MixinEntity
{
    ProtocolPointTypeTaskMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public bool CreateTask { get; set; }
}

[AutoInit]
public static class TaskManagementOperation
{
    public static readonly ExecuteSymbol<ICreateTaskEntity> UpdateRelatedTask; 
}
