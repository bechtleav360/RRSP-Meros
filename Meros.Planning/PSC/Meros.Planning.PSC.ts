//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const GoalKeyResultEntity = new Type<GoalKeyResultEntity>("GoalKeyResult");
export interface GoalKeyResultEntity extends Entities.Entity {
  Type: "GoalKeyResult";
  goal: Entities.Lite<ProjectGoalEntity>;
  name: string;
}

export module GoalKeyResultOperation {
  export const Save : Operations.ExecuteSymbol<GoalKeyResultEntity> = registerSymbol("Operation", "GoalKeyResultOperation.Save");
  export const Delete : Operations.DeleteSymbol<GoalKeyResultEntity> = registerSymbol("Operation", "GoalKeyResultOperation.Delete");
}

export const ProjectGoalEntity = new Type<ProjectGoalEntity>("ProjectGoal");
export interface ProjectGoalEntity extends Entities.Entity {
  Type: "ProjectGoal";
  project: Entities.Lite<Project.ProjectEntity>;
  goalId: string | null;
  title: string;
  summary: string | null;
  description: string | null;
  keyResults: Entities.MList<GoalKeyResultEntity>;
}

export module ProjectGoalOperation {
  export const Save : Operations.ExecuteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Delete");
}

