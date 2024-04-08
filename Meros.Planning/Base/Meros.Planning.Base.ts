//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const PlanningRoleEntity = new Type<PlanningRoleEntity>("PlanningRole");
export interface PlanningRoleEntity extends Entities.Entity {
  Type: "PlanningRole";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  team: Entities.Lite<ProjectTeamEntity>;
  member: Entities.Lite<Project.ProjectMemberEntity> | null;
  capacity: number;
  isRASCI: boolean;
}

export module PlanningRoleOperation {
  export const Save : Operations.ExecuteSymbol<PlanningRoleEntity> = registerSymbol("Operation", "PlanningRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlanningRoleEntity> = registerSymbol("Operation", "PlanningRoleOperation.Delete");
}

export const ProjectTeamEntity = new Type<ProjectTeamEntity>("ProjectTeam");
export interface ProjectTeamEntity extends Entities.Entity {
  Type: "ProjectTeam";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  color: string | null;
  members: Entities.MList<Entities.Lite<Project.ProjectMemberEntity>>;
}

export module ProjectTeamOperation {
  export const Save : Operations.ExecuteSymbol<ProjectTeamEntity> = registerSymbol("Operation", "ProjectTeamOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectTeamEntity> = registerSymbol("Operation", "ProjectTeamOperation.Delete");
}

