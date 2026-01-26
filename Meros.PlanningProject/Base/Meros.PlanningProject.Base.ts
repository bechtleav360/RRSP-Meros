//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Tasks from '../../Meros.Tasks/Meros.Tasks'


export const DefaultWeeklyProjectPlanEntity: Type<DefaultWeeklyProjectPlanEntity> = new Type<DefaultWeeklyProjectPlanEntity>("DefaultWeeklyProjectPlan");
export interface DefaultWeeklyProjectPlanEntity extends Entities.Entity {
  Type: "DefaultWeeklyProjectPlan";
  user: Entities.Lite<Authorization.UserEntity>;
  project: Entities.Lite<Project.ProjectEntity>;
  label: Entities.Lite<Tasks.LabelEntity> | null;
  time: number;
}

export namespace DefaultWeeklyProjectPlanOperation {
  export const Save : Operations.ExecuteSymbol<DefaultWeeklyProjectPlanEntity> = registerSymbol("Operation", "DefaultWeeklyProjectPlanOperation.Save");
  export const Delete : Operations.DeleteSymbol<DefaultWeeklyProjectPlanEntity> = registerSymbol("Operation", "DefaultWeeklyProjectPlanOperation.Delete");
}

export const PlanningRoleEntity: Type<PlanningRoleEntity> = new Type<PlanningRoleEntity>("PlanningRole");
export interface PlanningRoleEntity extends Entities.Entity {
  Type: "PlanningRole";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  users: Entities.MList<RoleUserEmbedded>;
  capacityPerWeek: number;
  allocated: number;
  unallocated: number;
}

export namespace PlanningRoleMessage {
  export const RequiresAtLeast0Persons: MessageKey = new MessageKey("PlanningRoleMessage", "RequiresAtLeast0Persons");
  export const AllocatedCapacityOverwritesCapacityPerWeek: MessageKey = new MessageKey("PlanningRoleMessage", "AllocatedCapacityOverwritesCapacityPerWeek");
  export const _0IsCurrentlyEditable: MessageKey = new MessageKey("PlanningRoleMessage", "_0IsCurrentlyEditable");
  export const _0IsCurrentlyViewableOnly: MessageKey = new MessageKey("PlanningRoleMessage", "_0IsCurrentlyViewableOnly");
  export const ProjectPlanning: MessageKey = new MessageKey("PlanningRoleMessage", "ProjectPlanning");
}

export namespace PlanningRoleOperation {
  export const Save : Operations.ExecuteSymbol<PlanningRoleEntity> = registerSymbol("Operation", "PlanningRoleOperation.Save");
  export const UpdateDefaultWeeklyPlan : Operations.ExecuteSymbol<PlanningRoleEntity> = registerSymbol("Operation", "PlanningRoleOperation.UpdateDefaultWeeklyPlan");
  export const Delete : Operations.DeleteSymbol<PlanningRoleEntity> = registerSymbol("Operation", "PlanningRoleOperation.Delete");
}

export const ProjectTeamEntity: Type<ProjectTeamEntity> = new Type<ProjectTeamEntity>("ProjectTeam");
export interface ProjectTeamEntity extends Entities.Entity {
  Type: "ProjectTeam";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  color: string | null;
  members: Entities.MList<Entities.Lite<Project.MemberEntity>>;
}

export namespace ProjectTeamOperation {
  export const Save : Operations.ExecuteSymbol<ProjectTeamEntity> = registerSymbol("Operation", "ProjectTeamOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectTeamEntity> = registerSymbol("Operation", "ProjectTeamOperation.Delete");
}

export const RoleUserEmbedded: Type<RoleUserEmbedded> = new Type<RoleUserEmbedded>("RoleUserEmbedded");
export interface RoleUserEmbedded extends Entities.EmbeddedEntity {
  Type: "RoleUserEmbedded";
  user: Entities.Lite<Authorization.UserEntity>;
  allocatedCapacity: number;
}

export const UserWeeklyPlanModel: Type<UserWeeklyPlanModel> = new Type<UserWeeklyPlanModel>("UserWeeklyPlanModel");
export interface UserWeeklyPlanModel extends Entities.ModelEntity {
  Type: "UserWeeklyPlanModel";
  user: Entities.Lite<Authorization.UserEntity>;
  avialable: number;
  thisProject: number;
  otherProjects: number;
  remained: number;
}

