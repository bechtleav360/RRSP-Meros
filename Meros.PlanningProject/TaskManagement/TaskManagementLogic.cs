using Meros.Project;
using Meros.Protocol;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PlanningProject.TaskManagement;
public static class TaskManagementLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(ProtocolPointTypeEntity), typeof(ProtocolPointTypeTaskMixin));


    }
}
