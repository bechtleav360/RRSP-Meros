//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Project from '../../Meros.Project/Meros.Project'


export const GoalKeyResultEntity = new Type<GoalKeyResultEntity>("GoalKeyResult");
export interface GoalKeyResultEntity extends Entities.Entity {
  Type: "GoalKeyResult";
  goal: Entities.Lite<ProjectGoalEntity>;
  name: string;
  order: number;
}

export module GoalKeyResultOperation {
  export const Save : Operations.ExecuteSymbol<GoalKeyResultEntity> = registerSymbol("Operation", "GoalKeyResultOperation.Save");
  export const Delete : Operations.DeleteSymbol<GoalKeyResultEntity> = registerSymbol("Operation", "GoalKeyResultOperation.Delete");
}

export interface IProjectScope extends Entities.Entity {
  project: Entities.Lite<Project.ProjectEntity>;
  parent: Entities.Lite<IProjectScope> | null;
  routeId: string | null;
  title: string;
}

export const ProjectGoalEntity = new Type<ProjectGoalEntity>("ProjectGoal");
export interface ProjectGoalEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectGoal";
  project: Entities.Lite<Project.ProjectEntity>;
  parent: Entities.Lite<IProjectScope> | null;
  routeId: string | null;
  title: string;
  summary: string | null;
  description: string | null;
  keyResults: Entities.MList<GoalKeyResultEntity>;
}

export module ProjectGoalOperation {
  export const Save : Operations.ExecuteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Save");
  export const RefreshId : Operations.ExecuteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.RefreshId");
  export const Delete : Operations.DeleteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Delete");
}

export const ProjectScopeEditingEntity = new Type<ProjectScopeEditingEntity>("ProjectScopeEditing");
export interface ProjectScopeEditingEntity extends Entities.Entity {
  Type: "ProjectScopeEditing";
  target: string;
  startTime: string /*DateTime*/;
  user: Entities.Lite<Authorization.UserEntity>;
  signalRConnectionID: string;
}

export module ProjectScopeEditingOperation {
  export const Delete : Operations.DeleteSymbol<ProjectScopeEditingEntity> = registerSymbol("Operation", "ProjectScopeEditingOperation.Delete");
}

export module PSCMessage {
  export const ProjectScopeCatalogue = new MessageKey("PSCMessage", "ProjectScopeCatalogue");
  export const ExpandAll = new MessageKey("PSCMessage", "ExpandAll");
  export const CollapseAll = new MessageKey("PSCMessage", "CollapseAll");
  export const PleaseConfirmYouWantToDeleteNode0WithAllSubNodes = new MessageKey("PSCMessage", "PleaseConfirmYouWantToDeleteNode0WithAllSubNodes");
}

