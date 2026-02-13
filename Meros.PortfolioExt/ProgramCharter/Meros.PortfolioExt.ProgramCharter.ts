//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Program from '../../Meros.Project/Program/Meros.Project.Program'


export const ProgramCharterEntity: Type<ProgramCharterEntity> = new Type<ProgramCharterEntity>("ProgramCharter");
export interface ProgramCharterEntity extends Entities.Entity {
  Type: "ProgramCharter";
  program: Entities.Lite<Program.ProgramEntity>;
  programVision: string | null;
  justification: string | null;
  businessContext: string | null;
  scope: string | null;
  exclusions: string | null;
  successCriteria: string | null;
  benefits: string | null;
  programControl: string | null;
  escalation: string | null;
}

export namespace ProgramCharterMessage {
  export const BasicData: MessageKey = new MessageKey("ProgramCharterMessage", "BasicData");
  export const ProgramApproach: MessageKey = new MessageKey("ProgramCharterMessage", "ProgramApproach");
}

export namespace ProgramCharterOperation {
  export const Save : Operations.ExecuteSymbol<ProgramCharterEntity> = registerSymbol("Operation", "ProgramCharterOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProgramCharterEntity> = registerSymbol("Operation", "ProgramCharterOperation.Delete");
}

