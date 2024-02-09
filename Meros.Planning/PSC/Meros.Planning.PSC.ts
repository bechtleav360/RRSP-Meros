//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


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
  keyResults: string | null;
  deadline: string /*DateOnly*/ | null;
  acceptedBy: Entities.Lite<Project.IProjectMember> | null;
  otherInformation: string | null;
}

export module ProjectGoalOperation {
  export const Save : Operations.ExecuteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Delete");
}

export module PSCMessage {
  export const ProjectScopeCatalogue = new MessageKey("PSCMessage", "ProjectScopeCatalogue");
  export const ExpandAll = new MessageKey("PSCMessage", "ExpandAll");
  export const CollapseAll = new MessageKey("PSCMessage", "CollapseAll");
  export const PleaseConfirmYouWantToDeleteNode0WithAllSubNodes = new MessageKey("PSCMessage", "PleaseConfirmYouWantToDeleteNode0WithAllSubNodes");
}

