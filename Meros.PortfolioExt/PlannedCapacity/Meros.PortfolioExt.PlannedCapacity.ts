//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const CapacityRoleEntity: Type<CapacityRoleEntity> = new Type<CapacityRoleEntity>("CapacityRole");
export interface CapacityRoleEntity extends Entities.Entity {
  Type: "CapacityRole";
  name: string;
}

export namespace CapacityRoleOperation {
  export const Save : Operations.ExecuteSymbol<CapacityRoleEntity> = registerSymbol("Operation", "CapacityRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<CapacityRoleEntity> = registerSymbol("Operation", "CapacityRoleOperation.Delete");
}

export const PlannedCapacityEntity: Type<PlannedCapacityEntity> = new Type<PlannedCapacityEntity>("PlannedCapacity");
export interface PlannedCapacityEntity extends Entities.Entity {
  Type: "PlannedCapacity";
  role: Entities.Lite<CapacityRoleEntity>;
  domain: Entities.Lite<Project.IDomainEntity> | null;
  parent: Entities.Lite<PlannedCapacityEntity> | null;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  capacityAmount: number;
}

export const PlannedCapacityLiteModel: Type<PlannedCapacityLiteModel> = new Type<PlannedCapacityLiteModel>("PlannedCapacityLiteModel");
export interface PlannedCapacityLiteModel extends Entities.ModelEntity {
  Type: "PlannedCapacityLiteModel";
  role: Entities.Lite<CapacityRoleEntity>;
  source: Entities.Lite<Project.IDomainEntity> | null;
}

export namespace PlannedCapacityMessage {
  export const TheParentDoesNotHaveAnyPlannedCapacity: MessageKey = new MessageKey("PlannedCapacityMessage", "TheParentDoesNotHaveAnyPlannedCapacity");
  export const Allocated: MessageKey = new MessageKey("PlannedCapacityMessage", "Allocated");
}

export namespace PlannedCapacityOperation {
  export const Save : Operations.ExecuteSymbol<PlannedCapacityEntity> = registerSymbol("Operation", "PlannedCapacityOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlannedCapacityEntity> = registerSymbol("Operation", "PlannedCapacityOperation.Delete");
}

export const PlanningRolePlannedCapacityMixin: Type<PlanningRolePlannedCapacityMixin> = new Type<PlanningRolePlannedCapacityMixin>("PlanningRolePlannedCapacityMixin");
export interface PlanningRolePlannedCapacityMixin extends Entities.MixinEntity {
  Type: "PlanningRolePlannedCapacityMixin";
  capacity: Entities.Lite<PlannedCapacityEntity> | null;
}

