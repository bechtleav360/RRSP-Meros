//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Program from '../../Meros.Project/Program/Meros.Project.Program'


export const ProgramBusinessCaseEntity: Type<ProgramBusinessCaseEntity> = new Type<ProgramBusinessCaseEntity>("ProgramBusinessCase");
export interface ProgramBusinessCaseEntity extends Entities.Entity {
  Type: "ProgramBusinessCase";
  program: Entities.Lite<Program.ProgramEntity>;
  situation: string | null;
  urgency: string | null;
  impactOnStrategicObjectives: string | null;
  impactOnProcesses: string | null;
  programScope: string | null;
  assumptions: string | null;
  constraints: string | null;
}

export namespace ProgramBusinessCaseMessage {
  export const BasicData: MessageKey = new MessageKey("ProgramBusinessCaseMessage", "BasicData");
  export const Direction: MessageKey = new MessageKey("ProgramBusinessCaseMessage", "Direction");
  export const EditGoals: MessageKey = new MessageKey("ProgramBusinessCaseMessage", "EditGoals");
}

export namespace ProgramBusinessCaseOperation {
  export const Save : Operations.ExecuteSymbol<ProgramBusinessCaseEntity> = registerSymbol("Operation", "ProgramBusinessCaseOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProgramBusinessCaseEntity> = registerSymbol("Operation", "ProgramBusinessCaseOperation.Delete");
}

