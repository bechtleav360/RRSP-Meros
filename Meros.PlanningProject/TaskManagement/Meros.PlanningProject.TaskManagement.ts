//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const ProtocolPointTypeTaskMixin: Type<ProtocolPointTypeTaskMixin> = new Type<ProtocolPointTypeTaskMixin>("ProtocolPointTypeTaskMixin");
export interface ProtocolPointTypeTaskMixin extends Entities.MixinEntity {
  Type: "ProtocolPointTypeTaskMixin";
  createTask: boolean;
}

export namespace TaskManagementOperation {
  export const UpdateRelatedTask : Operations.ExecuteSymbol<Project.ICreateTaskEntity> = registerSymbol("Operation", "TaskManagementOperation.UpdateRelatedTask");
}

