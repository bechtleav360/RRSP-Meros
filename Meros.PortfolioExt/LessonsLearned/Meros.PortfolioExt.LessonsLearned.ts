//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Rules from '../../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Tasks from '../../Meros.Tasks/Meros.Tasks'


export namespace LessonsLearnedCondition {
  export const EveryOne : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "LessonsLearnedCondition.EveryOne");
  export const Members : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "LessonsLearnedCondition.Members");
  export const OnlyMe : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "LessonsLearnedCondition.OnlyMe");
}

export const LessonsLearnedEntity: Type<LessonsLearnedEntity> = new Type<LessonsLearnedEntity>("LessonsLearned");
export interface LessonsLearnedEntity extends Entities.Entity {
  Type: "LessonsLearned";
  createdBy: Entities.Lite<Authorization.UserEntity>;
  domain: Entities.Lite<Project.IDomainEntity>;
  type: LessonsLearnedType;
  visibility: LessonsLearnedVisibility;
  title: string;
  description: string;
  resolution: string | null;
}

export namespace LessonsLearnedOperation {
  export const CreateTaskFromLessonLearned : Operations.ConstructSymbol_From<Tasks.TaskEntity, LessonsLearnedEntity> = registerSymbol("Operation", "LessonsLearnedOperation.CreateTaskFromLessonLearned");
  export const Save : Operations.ExecuteSymbol<LessonsLearnedEntity> = registerSymbol("Operation", "LessonsLearnedOperation.Save");
  export const Delete : Operations.DeleteSymbol<LessonsLearnedEntity> = registerSymbol("Operation", "LessonsLearnedOperation.Delete");
}

export const LessonsLearnedType: EnumType<LessonsLearnedType> = new EnumType<LessonsLearnedType>("LessonsLearnedType");
export type LessonsLearnedType =
  "Problem" |
  "BestPractice" |
  "Suggestion";

export const LessonsLearnedVisibility: EnumType<LessonsLearnedVisibility> = new EnumType<LessonsLearnedVisibility>("LessonsLearnedVisibility");
export type LessonsLearnedVisibility =
  "ForMe" |
  "ForCurrentMembers" |
  "ForEveryOne";

