//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Career from '../Meros.Career'


export const PlanningEntity: Type<PlanningEntity> = new Type<PlanningEntity>("Planning");
export interface PlanningEntity extends Entities.Entity {
  Type: "Planning";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  state: PlanningState;
  previous: Entities.Lite<PlanningEntity> | null;
  targets: Entities.MList<PlanningTargetEntity>;
}

export module PlanningMessage {
  export const ThisPlanIsNotTheLastPlan: MessageKey = new MessageKey("PlanningMessage", "ThisPlanIsNotTheLastPlan");
  export const Next: MessageKey = new MessageKey("PlanningMessage", "Next");
}

export const PlanningModel: Type<PlanningModel> = new Type<PlanningModel>("PlanningModel");
export interface PlanningModel extends Entities.ModelEntity {
  Type: "PlanningModel";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  careerPathLevel: Career.CareerPathLevelEntity;
  plannedCareerPathLevel: Entities.Lite<Career.CareerPathLevelEntity>;
  plannedSalaryLevel: Entities.Lite<Career.SalaryLevelEntity>;
  skillLevels: Entities.MList<Career.SkillLevelEmbedded>;
}

export module PlanningOperation {
  export const CreatePlanFromUser : Operations.ConstructSymbol_From<PlanningEntity, Authorization.UserEntity> = registerSymbol("Operation", "PlanningOperation.CreatePlanFromUser");
  export const CreateNext : Operations.ConstructSymbol_From<PlanningEntity, PlanningEntity> = registerSymbol("Operation", "PlanningOperation.CreateNext");
  export const Save : Operations.ExecuteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.Delete");
}

export const PlanningState: EnumType<PlanningState> = new EnumType<PlanningState>("PlanningState");
export type PlanningState =
  "New" |
  "Active" |
  "Closed";

export const PlanningTargetEntity: Type<PlanningTargetEntity> = new Type<PlanningTargetEntity>("PlanningTarget");
export interface PlanningTargetEntity extends Entities.Entity {
  Type: "PlanningTarget";
  planning: Entities.Lite<PlanningEntity>;
  type: PlanningTargetType;
  money: number | null;
  endDate: string /*DateOnly*/ | null;
  completed: boolean;
  text: string | null;
  order: number;
  skillLevels: Entities.MList<Career.SkillLevelEmbedded>;
}

export module PlanningTargetOperation {
  export const Clone : Operations.ConstructSymbol_From<PlanningTargetEntity, PlanningTargetEntity> = registerSymbol("Operation", "PlanningTargetOperation.Clone");
  export const Save : Operations.ExecuteSymbol<PlanningTargetEntity> = registerSymbol("Operation", "PlanningTargetOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlanningTargetEntity> = registerSymbol("Operation", "PlanningTargetOperation.Delete");
}

export const PlanningTargetType: EnumType<PlanningTargetType> = new EnumType<PlanningTargetType>("PlanningTargetType");
export type PlanningTargetType =
  "Certificate" |
  "Learning" |
  "Experience" |
  "Text";

