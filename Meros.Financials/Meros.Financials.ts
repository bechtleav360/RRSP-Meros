//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as StatusReport from '../Meros.StatusReport/Meros.StatusReport'


export const CameralisticAllocationEntity: Type<CameralisticAllocationEntity> = new Type<CameralisticAllocationEntity>("CameralisticAllocation");
export interface CameralisticAllocationEntity extends Entities.Entity {
  Type: "CameralisticAllocation";
  name: string;
}

export namespace CameralisticAllocationOperation {
  export const Save : Operations.ExecuteSymbol<CameralisticAllocationEntity> = registerSymbol("Operation", "CameralisticAllocationOperation.Save");
  export const Delete : Operations.DeleteSymbol<CameralisticAllocationEntity> = registerSymbol("Operation", "CameralisticAllocationOperation.Delete");
}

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

export const ExpenditureEntity: Type<ExpenditureEntity> = new Type<ExpenditureEntity>("Expenditure");
export interface ExpenditureEntity extends Entities.Entity {
  Type: "Expenditure";
  revenue: Entities.Lite<RevenueEntity>;
  title: string;
  date: string /*DateOnly*/;
  partner: Entities.Lite<ContractualPartnerEntity> | null;
  type: Entities.Lite<ExpenditureTypeEntity>;
  amount: number;
}

export namespace ExpenditureOperation {
  export const Save : Operations.ExecuteSymbol<ExpenditureEntity> = registerSymbol("Operation", "ExpenditureOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExpenditureEntity> = registerSymbol("Operation", "ExpenditureOperation.Delete");
}

export const ExpenditureTypeEntity: Type<ExpenditureTypeEntity> = new Type<ExpenditureTypeEntity>("ExpenditureType");
export interface ExpenditureTypeEntity extends Entities.Entity {
  Type: "ExpenditureType";
  name: string;
}

export namespace ExpenditureTypeOperation {
  export const Save : Operations.ExecuteSymbol<ExpenditureTypeEntity> = registerSymbol("Operation", "ExpenditureTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExpenditureTypeEntity> = registerSymbol("Operation", "ExpenditureTypeOperation.Delete");
}

export namespace FinancialMessage {
  export const FinanceManagement: MessageKey = new MessageKey("FinancialMessage", "FinanceManagement");
  export const YearShouldBe0: MessageKey = new MessageKey("FinancialMessage", "YearShouldBe0");
  export const IsPartOf0: MessageKey = new MessageKey("FinancialMessage", "IsPartOf0");
  export const TotalRevenue: MessageKey = new MessageKey("FinancialMessage", "TotalRevenue");
  export const _0Title: MessageKey = new MessageKey("FinancialMessage", "_0Title");
  export const TotalExpenditure: MessageKey = new MessageKey("FinancialMessage", "TotalExpenditure");
  export const _0Bookings: MessageKey = new MessageKey("FinancialMessage", "_0Bookings");
  export const TotalAvailable: MessageKey = new MessageKey("FinancialMessage", "TotalAvailable");
  export const Utilization: MessageKey = new MessageKey("FinancialMessage", "Utilization");
  export const OverviewByBudgetTitle: MessageKey = new MessageKey("FinancialMessage", "OverviewByBudgetTitle");
}

export const RevenueEntity: Type<RevenueEntity> = new Type<RevenueEntity>("Revenue");
export interface RevenueEntity extends Entities.Entity {
  Type: "Revenue";
  project: Entities.Lite<Project.ProjectEntity>;
  financialYear: number;
  title: string;
  cameralisticAllocation: Entities.Lite<CameralisticAllocationEntity>;
  type: Entities.Lite<RevenueTypeEntity>;
  status: RevenueStatus;
  amount: number;
}

export const RevenueLiteModel: Type<RevenueLiteModel> = new Type<RevenueLiteModel>("RevenueLiteModel");
export interface RevenueLiteModel extends Entities.ModelEntity {
  Type: "RevenueLiteModel";
  financialYear: number;
  project: Entities.Lite<Project.ProjectEntity>;
  title: string;
}

export namespace RevenueOperation {
  export const Save : Operations.ExecuteSymbol<RevenueEntity> = registerSymbol("Operation", "RevenueOperation.Save");
  export const Delete : Operations.DeleteSymbol<RevenueEntity> = registerSymbol("Operation", "RevenueOperation.Delete");
}

export const RevenueStatus: EnumType<RevenueStatus> = new EnumType<RevenueStatus>("RevenueStatus");
export type RevenueStatus =
  "Active" |
  "Inactive";

export const RevenueTypeEntity: Type<RevenueTypeEntity> = new Type<RevenueTypeEntity>("RevenueType");
export interface RevenueTypeEntity extends Entities.Entity {
  Type: "RevenueType";
  name: string;
}

export namespace RevenueTypeOperation {
  export const Save : Operations.ExecuteSymbol<RevenueTypeEntity> = registerSymbol("Operation", "RevenueTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<RevenueTypeEntity> = registerSymbol("Operation", "RevenueTypeOperation.Delete");
}

export const StatusReportFinancialMixin: Type<StatusReportFinancialMixin> = new Type<StatusReportFinancialMixin>("StatusReportFinancialMixin");
export interface StatusReportFinancialMixin extends Entities.MixinEntity {
  Type: "StatusReportFinancialMixin";
  totalRevenue: number | null;
  totalExpenditure: number | null;
}

export namespace StatusReportFinancialOperation {
  export const UpdateFinancialData : Operations.ExecuteSymbol<StatusReport.StatusReportEntity> = registerSymbol("Operation", "StatusReportFinancialOperation.UpdateFinancialData");
}

