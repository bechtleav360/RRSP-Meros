//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'


export const ContractualPartnerEntity: Type<ContractualPartnerEntity> = new Type<ContractualPartnerEntity>("ContractualPartner");
export interface ContractualPartnerEntity extends Entities.Entity {
  Type: "ContractualPartner";
  name: string;
  eMail: string;
}

export namespace ContractualPartnerOperation {
  export const Save : Operations.ExecuteSymbol<ContractualPartnerEntity> = registerSymbol("Operation", "ContractualPartnerOperation.Save");
  export const Delete : Operations.DeleteSymbol<ContractualPartnerEntity> = registerSymbol("Operation", "ContractualPartnerOperation.Delete");
}

export const DomainRoleFinancialMixin: Type<DomainRoleFinancialMixin> = new Type<DomainRoleFinancialMixin>("DomainRoleFinancialMixin");
export interface DomainRoleFinancialMixin extends Entities.MixinEntity {
  Type: "DomainRoleFinancialMixin";
  financial: Project.AccessLevel;
}

export const ExpeditureEntity: Type<ExpeditureEntity> = new Type<ExpeditureEntity>("Expediture");
export interface ExpeditureEntity extends Entities.Entity {
  Type: "Expediture";
  project: Entities.Lite<Project.ProjectEntity>;
  date: string /*DateOnly*/;
  partner: Entities.Lite<ContractualPartnerEntity>;
  type: Entities.Lite<ExpeditureTypeEntity>;
  amount: number;
  state: ExpeditureState;
}

export namespace ExpeditureOperation {
  export const Save : Operations.ExecuteSymbol<ExpeditureEntity> = registerSymbol("Operation", "ExpeditureOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExpeditureEntity> = registerSymbol("Operation", "ExpeditureOperation.Delete");
}

export const ExpeditureState: EnumType<ExpeditureState> = new EnumType<ExpeditureState>("ExpeditureState");
export type ExpeditureState =
  "ApplicationSubmitted" |
  "TechnicalReview" |
  "BudgetaryReview" |
  "Approved";

export const ExpeditureTypeEntity: Type<ExpeditureTypeEntity> = new Type<ExpeditureTypeEntity>("ExpeditureType");
export interface ExpeditureTypeEntity extends Entities.Entity {
  Type: "ExpeditureType";
  name: string;
}

export namespace ExpeditureTypeOperation {
  export const Save : Operations.ExecuteSymbol<ExpeditureTypeEntity> = registerSymbol("Operation", "ExpeditureTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExpeditureTypeEntity> = registerSymbol("Operation", "ExpeditureTypeOperation.Delete");
}

export namespace FinancialsMessage {
  export const Financials: MessageKey = new MessageKey("FinancialsMessage", "Financials");
  export const ApprovedRevenues: MessageKey = new MessageKey("FinancialsMessage", "ApprovedRevenues");
  export const TotalBudget: MessageKey = new MessageKey("FinancialsMessage", "TotalBudget");
  export const YouCanNotMix0And1ForTheSameYear: MessageKey = new MessageKey("FinancialsMessage", "YouCanNotMix0And1ForTheSameYear");
  export const CurrentRemainingAmount: MessageKey = new MessageKey("FinancialsMessage", "CurrentRemainingAmount");
  export const BudgetDeviation: MessageKey = new MessageKey("FinancialsMessage", "BudgetDeviation");
  export const GroupBy: MessageKey = new MessageKey("FinancialsMessage", "GroupBy");
  export const ApprovedAmount: MessageKey = new MessageKey("FinancialsMessage", "ApprovedAmount");
  export const Info: MessageKey = new MessageKey("FinancialsMessage", "Info");
  export const RevenuesForTheCurrentAndPreviousYears: MessageKey = new MessageKey("FinancialsMessage", "RevenuesForTheCurrentAndPreviousYears");
  export const ProportionOfTheForecasteExpedituresThatCanStillBeConsumedToday: MessageKey = new MessageKey("FinancialsMessage", "ProportionOfTheForecasteExpedituresThatCanStillBeConsumedToday");
}

export const ForecastEntity: Type<ForecastEntity> = new Type<ForecastEntity>("Forecast");
export interface ForecastEntity extends Entities.Entity {
  Type: "Forecast";
  project: Entities.Lite<Project.ProjectEntity>;
  year: number;
  quarter: ForecastQuarter;
  amount: number;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export namespace ForecastOperation {
  export const Save : Operations.ExecuteSymbol<ForecastEntity> = registerSymbol("Operation", "ForecastOperation.Save");
  export const Delete : Operations.DeleteSymbol<ForecastEntity> = registerSymbol("Operation", "ForecastOperation.Delete");
}

export const ForecastQuarter: EnumType<ForecastQuarter> = new EnumType<ForecastQuarter>("ForecastQuarter");
export type ForecastQuarter =
  "FullYear" |
  "Q1" |
  "Q2" |
  "Q3" |
  "Q4";

export const ProjectFinancialMixin: Type<ProjectFinancialMixin> = new Type<ProjectFinancialMixin>("ProjectFinancialMixin");
export interface ProjectFinancialMixin extends Entities.MixinEntity {
  Type: "ProjectFinancialMixin";
  budgetReserve: number;
  emergencyReserve: number;
}

export const RevenueEntity: Type<RevenueEntity> = new Type<RevenueEntity>("Revenue");
export interface RevenueEntity extends Entities.Entity {
  Type: "Revenue";
  project: Entities.Lite<Project.ProjectEntity>;
  year: number;
  chapter: string;
  title: string;
  amount: number;
  isTransferable: boolean;
  eUCoFounding: boolean;
}

export namespace RevenueOperation {
  export const Save : Operations.ExecuteSymbol<RevenueEntity> = registerSymbol("Operation", "RevenueOperation.Save");
  export const Delete : Operations.DeleteSymbol<RevenueEntity> = registerSymbol("Operation", "RevenueOperation.Delete");
}

