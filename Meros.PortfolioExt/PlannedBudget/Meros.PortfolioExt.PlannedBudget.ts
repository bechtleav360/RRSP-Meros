//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const PlannedBudgetEntity: Type<PlannedBudgetEntity> = new Type<PlannedBudgetEntity>("PlannedBudget");
export interface PlannedBudgetEntity extends Entities.Entity {
  Type: "PlannedBudget";
  domain: Entities.Lite<Project.IDomainEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  budgetAmount: number;
}

export namespace PlannedBudgetMessage {
  export const CurrentBudget: MessageKey = new MessageKey("PlannedBudgetMessage", "CurrentBudget");
  export const Budget: MessageKey = new MessageKey("PlannedBudgetMessage", "Budget");
  export const Allocated: MessageKey = new MessageKey("PlannedBudgetMessage", "Allocated");
}

export namespace PlannedBudgetOperation {
  export const Save : Operations.ExecuteSymbol<PlannedBudgetEntity> = registerSymbol("Operation", "PlannedBudgetOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlannedBudgetEntity> = registerSymbol("Operation", "PlannedBudgetOperation.Delete");
}

