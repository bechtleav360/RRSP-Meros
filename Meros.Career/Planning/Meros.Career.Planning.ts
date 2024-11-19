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
  agreedOn: string /*DateOnly*/;
  state: PlanningState;
  previous: Entities.Lite<PlanningEntity> | null;
  targets: Entities.MList<PlanningTargetEntity>;
}

export module PlanningMessage {
  export const ThisPlanIsNotTheLastPlan: MessageKey = new MessageKey("PlanningMessage", "ThisPlanIsNotTheLastPlan");
  export const Current: MessageKey = new MessageKey("PlanningMessage", "Current");
  export const Next: MessageKey = new MessageKey("PlanningMessage", "Next");
  export const TargetText: MessageKey = new MessageKey("PlanningMessage", "TargetText");
  export const PleaseEnterTargetDescription: MessageKey = new MessageKey("PlanningMessage", "PleaseEnterTargetDescription");
  export const ShowAll: MessageKey = new MessageKey("PlanningMessage", "ShowAll");
  export const GeneralSkills: MessageKey = new MessageKey("PlanningMessage", "GeneralSkills");
  export const CreateCertificate: MessageKey = new MessageKey("PlanningMessage", "CreateCertificate");
  export const CreateTraining: MessageKey = new MessageKey("PlanningMessage", "CreateTraining");
}

export const PlanningModel: Type<PlanningModel> = new Type<PlanningModel>("PlanningModel");
export interface PlanningModel extends Entities.ModelEntity {
  Type: "PlanningModel";
  careerPath: Entities.Lite<Career.CareerPathEntity>;
  step: Entities.Lite<Career.CareerPathStepEntity>;
  skills: Entities.MList<Career.SkillEntity>;
}

export module PlanningOperation {
  export const CreatePlanFromUser : Operations.ConstructSymbol_From<PlanningEntity, Authorization.UserEntity> = registerSymbol("Operation", "PlanningOperation.CreatePlanFromUser");
  export const CreateNext : Operations.ConstructSymbol_From<PlanningEntity, PlanningEntity> = registerSymbol("Operation", "PlanningOperation.CreateNext");
  export const Activate : Operations.ExecuteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.Activate");
  export const BackToDraft : Operations.ExecuteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.BackToDraft");
  export const Close : Operations.ExecuteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.Close");
  export const Reopen : Operations.ExecuteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.Reopen");
  export const Save : Operations.ExecuteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlanningEntity> = registerSymbol("Operation", "PlanningOperation.Delete");
}

export const PlanningState: EnumType<PlanningState> = new EnumType<PlanningState>("PlanningState");
export type PlanningState =
  "Draft" |
  "Active" |
  "Closed";

export const PlanningTargetEntity: Type<PlanningTargetEntity> = new Type<PlanningTargetEntity>("PlanningTarget");
export interface PlanningTargetEntity extends Entities.Entity {
  Type: "PlanningTarget";
  planning: Entities.Lite<PlanningEntity>;
  type: PlanningTargetType;
  deadline: string /*DateOnly*/;
  completed: boolean;
  text: string | null;
  order: number;
  certificate: Entities.Lite<Career.CertificateEntity> | null;
  training: Entities.Lite<Career.TrainingEntity> | null;
  skillLevels: Entities.MList<Career.SkillLevelEmbedded>;
}

export const PlanningTargetType: EnumType<PlanningTargetType> = new EnumType<PlanningTargetType>("PlanningTargetType");
export type PlanningTargetType =
  "Certificate" |
  "Training" |
  "Learning" |
  "Experience" |
  "Text";

