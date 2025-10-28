//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'
import * as Protocol from '../Meros.Protocol/Meros.Protocol'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'


export const DomainRiskMixin: Type<DomainRiskMixin> = new Type<DomainRiskMixin>("DomainRiskMixin");
export interface DomainRiskMixin extends Entities.MixinEntity {
  Type: "DomainRiskMixin";
  riskManagement: RiskManagementEmbedded | null;
}

export const DomainRoleRiskMixin: Type<DomainRoleRiskMixin> = new Type<DomainRoleRiskMixin>("DomainRoleRiskMixin");
export interface DomainRoleRiskMixin extends Entities.MixinEntity {
  Type: "DomainRoleRiskMixin";
  risk: Project.AccessLevel;
}

export const EscalationLevel: EnumType<EscalationLevel> = new EnumType<EscalationLevel>("EscalationLevel");
export type EscalationLevel =
  "Project" |
  "Program" |
  "Portfolio" |
  "SuperPortfolio";

export const EscalationType: EnumType<EscalationType> = new EnumType<EscalationType>("EscalationType");
export type EscalationType =
  "Escalation" |
  "Deescalation";

export const MilestoneRiskMixin: Type<MilestoneRiskMixin> = new Type<MilestoneRiskMixin>("MilestoneRiskMixin");
export interface MilestoneRiskMixin extends Entities.MixinEntity {
  Type: "MilestoneRiskMixin";
  addToRisk: boolean;
}

export const PESTELCategoryType: EnumType<PESTELCategoryType> = new EnumType<PESTELCategoryType>("PESTELCategoryType");
export type PESTELCategoryType =
  "Political" |
  "Econimical" |
  "Social" |
  "Technical" |
  "Ecological" |
  "Legal";

export const ProtocolRiskMixin: Type<ProtocolRiskMixin> = new Type<ProtocolRiskMixin>("ProtocolRiskMixin");
export interface ProtocolRiskMixin extends Entities.MixinEntity {
  Type: "ProtocolRiskMixin";
  risk: boolean;
}

export const RiskAssessmentHistoryEmbedded: Type<RiskAssessmentHistoryEmbedded> = new Type<RiskAssessmentHistoryEmbedded>("RiskAssessmentHistoryEmbedded");
export interface RiskAssessmentHistoryEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskAssessmentHistoryEmbedded";
  date: string /*DateTime*/;
  probability: number | null;
  impact: number | null;
}

export const RiskCategoryEntity: Type<RiskCategoryEntity> = new Type<RiskCategoryEntity>("RiskCategory");
export interface RiskCategoryEntity extends Entities.Entity {
  Type: "RiskCategory";
  table: Entities.Lite<RiskCategoryTableEntity>;
  name: string;
  color: string;
  fontColor: string | null;
  order: number;
}

export const RiskCategoryLiteModel: Type<RiskCategoryLiteModel> = new Type<RiskCategoryLiteModel>("RiskCategoryLiteModel");
export interface RiskCategoryLiteModel extends Entities.ModelEntity {
  Type: "RiskCategoryLiteModel";
  name: string;
  color: string;
}

export namespace RiskCategoryOperation {
  export const Save : Operations.ExecuteSymbol<RiskCategoryEntity> = registerSymbol("Operation", "RiskCategoryOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskCategoryEntity> = registerSymbol("Operation", "RiskCategoryOperation.Delete");
}

export const RiskCategoryTableEntity: Type<RiskCategoryTableEntity> = new Type<RiskCategoryTableEntity>("RiskCategoryTable");
export interface RiskCategoryTableEntity extends Entities.Entity {
  Type: "RiskCategoryTable";
  name: string;
  impactRanges: Entities.MList<RiskRangeEmbedded>;
  probabilityRanges: Entities.MList<RiskRangeEmbedded>;
  categories: Entities.MList<RiskCategoryEntity>;
  cells: Entities.MList<RiskCellEmbedded>;
}

export namespace RiskCategoryTableMessage {
  export const Probability: MessageKey = new MessageKey("RiskCategoryTableMessage", "Probability");
  export const Impact: MessageKey = new MessageKey("RiskCategoryTableMessage", "Impact");
  export const AtLeastOneImpactRangeIsRequired: MessageKey = new MessageKey("RiskCategoryTableMessage", "AtLeastOneImpactRangeIsRequired");
  export const AtLeastOneProbabilityRangeIsRequired: MessageKey = new MessageKey("RiskCategoryTableMessage", "AtLeastOneProbabilityRangeIsRequired");
  export const AtLeastOneRiskCategoryIsRequired: MessageKey = new MessageKey("RiskCategoryTableMessage", "AtLeastOneRiskCategoryIsRequired");
  export const TheMinValueOfFirstRangeShouldBeZero: MessageKey = new MessageKey("RiskCategoryTableMessage", "TheMinValueOfFirstRangeShouldBeZero");
  export const TheMaxValueOfLastRangeShouldBeOneHundred: MessageKey = new MessageKey("RiskCategoryTableMessage", "TheMaxValueOfLastRangeShouldBeOneHundred");
  export const TheMinValueShouldBeEqualToTheMaxValueOfPreviousRangePlusOne: MessageKey = new MessageKey("RiskCategoryTableMessage", "TheMinValueShouldBeEqualToTheMaxValueOfPreviousRangePlusOne");
  export const CalculateCategories: MessageKey = new MessageKey("RiskCategoryTableMessage", "CalculateCategories");
  export const MaxValueCannotBeSmallerThanMinValue: MessageKey = new MessageKey("RiskCategoryTableMessage", "MaxValueCannotBeSmallerThanMinValue");
  export const ModifyingUsedRiskCategoryTableIsNotAllowed: MessageKey = new MessageKey("RiskCategoryTableMessage", "ModifyingUsedRiskCategoryTableIsNotAllowed");
}

export namespace RiskCategoryTableOperation {
  export const Clone : Operations.ConstructSymbol_From<RiskCategoryTableEntity, RiskCategoryTableEntity> = registerSymbol("Operation", "RiskCategoryTableOperation.Clone");
  export const Save : Operations.ExecuteSymbol<RiskCategoryTableEntity> = registerSymbol("Operation", "RiskCategoryTableOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskCategoryTableEntity> = registerSymbol("Operation", "RiskCategoryTableOperation.Delete");
}

export const RiskCellEmbedded: Type<RiskCellEmbedded> = new Type<RiskCellEmbedded>("RiskCellEmbedded");
export interface RiskCellEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskCellEmbedded";
  impact: number;
  probability: number;
  category: number;
}

export const RiskEntity: Type<RiskEntity> = new Type<RiskEntity>("Risk");
export interface RiskEntity extends Entities.Entity {
  Type: "Risk";
  domain: Entities.Lite<Project.IDomainEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  riskLibrary: Entities.Lite<RiskLibraryEntity> | null;
  date: string /*DateOnly*/;
  riskNumber: number | null;
  title: string;
  type: RiskType;
  origin: RiskOrigin;
  riskReporter: Entities.Lite<Project.IDomainMember> | null;
  pESTELCategory: PESTELCategoryType;
  riskDescription: string | null;
  causeDescription: string | null;
  impactDescription: string | null;
  riskOwner: Entities.Lite<Project.IDomainMember> | null;
  impactOnTime: boolean;
  impactOnBudget: boolean;
  impactOnQuality: boolean;
  status: RiskStatusType;
  probability: number | null;
  impact: number | null;
  category: Entities.Lite<RiskCategoryEntity> | null;
  preventive: RiskMeasureEmbedded | null;
  corrective: RiskMeasureEmbedded | null;
  selectedMeasure: RiskMeasureType | null;
  measuredProbability: number | null;
  measuredImpact: number | null;
  priority: RiskPriorityType | null;
  protocolPoint: Entities.Lite<Protocol.ProtocolPointEntity> | null;
  milestone: Entities.Lite<Protocol.MilestoneEntity> | null;
  assessmentHistory: Entities.MList<RiskAssessmentHistoryEmbedded>;
  escalationHistory: Entities.MList<RiskEscalationEmbedded>;
  currentEscalationLevel: EscalationLevel;
}

export const RiskEscalationEmbedded: Type<RiskEscalationEmbedded> = new Type<RiskEscalationEmbedded>("RiskEscalationEmbedded");
export interface RiskEscalationEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskEscalationEmbedded";
  from: Entities.Lite<Project.IDomainEntity>;
  to: Entities.Lite<Project.IDomainEntity>;
  doneAt: string /*DateTime*/;
  doneBy: Entities.Lite<Authorization.UserEntity>;
  type: EscalationType;
  fromEscalationLevel: EscalationLevel;
}

export const RiskLibraryEntity: Type<RiskLibraryEntity> = new Type<RiskLibraryEntity>("RiskLibrary");
export interface RiskLibraryEntity extends Entities.Entity {
  Type: "RiskLibrary";
  title: string;
  pESTELCategory: PESTELCategoryType;
  riskDescription: string | null;
  causeDescription: string | null;
  impactDescription: string | null;
  impactOnTime: boolean;
  impactOnBudget: boolean;
  impactOnQuality: boolean;
  preventiveMeasureDescription: string | null;
  correctiveMeasureDescription: string | null;
}

export namespace RiskLibraryOperation {
  export const CreateRiskLibraryFromRisk : Operations.ConstructSymbol_From<RiskLibraryEntity, RiskEntity> = registerSymbol("Operation", "RiskLibraryOperation.CreateRiskLibraryFromRisk");
  export const Save : Operations.ExecuteSymbol<RiskLibraryEntity> = registerSymbol("Operation", "RiskLibraryOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskLibraryEntity> = registerSymbol("Operation", "RiskLibraryOperation.Delete");
}

export const RiskManagementEmbedded: Type<RiskManagementEmbedded> = new Type<RiskManagementEmbedded>("RiskManagementEmbedded");
export interface RiskManagementEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskManagementEmbedded";
  riskManager: Entities.Lite<Authorization.UserEntity>;
  overallValue: number;
  riskCategoryTable: Entities.Lite<RiskCategoryTableEntity> | null;
  chanceCategoryTable: Entities.Lite<RiskCategoryTableEntity> | null;
}

export const RiskMeasureEmbedded: Type<RiskMeasureEmbedded> = new Type<RiskMeasureEmbedded>("RiskMeasureEmbedded");
export interface RiskMeasureEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskMeasureEmbedded";
  measureDescription: string;
  reducedRiskValue: number;
  costsInPD: number;
}

export const RiskMeasureType: EnumType<RiskMeasureType> = new EnumType<RiskMeasureType>("RiskMeasureType");
export type RiskMeasureType =
  "Preventive" |
  "Corrective";

export namespace RiskMessage {
  export const RiskManagement: MessageKey = new MessageKey("RiskMessage", "RiskManagement");
  export const RiskIdentification: MessageKey = new MessageKey("RiskMessage", "RiskIdentification");
  export const RiskAssessment: MessageKey = new MessageKey("RiskMessage", "RiskAssessment");
  export const PlanningOfMeasures: MessageKey = new MessageKey("RiskMessage", "PlanningOfMeasures");
  export const MeasureEvaluation: MessageKey = new MessageKey("RiskMessage", "MeasureEvaluation");
  export const EvaluationBeforeMeasurments: MessageKey = new MessageKey("RiskMessage", "EvaluationBeforeMeasurments");
  export const EvaluationByMeasuers: MessageKey = new MessageKey("RiskMessage", "EvaluationByMeasuers");
  export const ImpactValue: MessageKey = new MessageKey("RiskMessage", "ImpactValue");
  export const RiskValue: MessageKey = new MessageKey("RiskMessage", "RiskValue");
  export const CostOfMeasure: MessageKey = new MessageKey("RiskMessage", "CostOfMeasure");
  export const MeasuredImpactValue: MessageKey = new MessageKey("RiskMessage", "MeasuredImpactValue");
  export const MeasuredRiskValue: MessageKey = new MessageKey("RiskMessage", "MeasuredRiskValue");
  export const MeasureDescription: MessageKey = new MessageKey("RiskMessage", "MeasureDescription");
  export const MeasureIsNotDefined: MessageKey = new MessageKey("RiskMessage", "MeasureIsNotDefined");
  export const PreventiveMeasureCost: MessageKey = new MessageKey("RiskMessage", "PreventiveMeasureCost");
  export const CorrectiveMeasureCost: MessageKey = new MessageKey("RiskMessage", "CorrectiveMeasureCost");
  export const ReducedRiskValue: MessageKey = new MessageKey("RiskMessage", "ReducedRiskValue");
  export const ReducedRiskPercent: MessageKey = new MessageKey("RiskMessage", "ReducedRiskPercent");
  export const PreventiveTotalValue: MessageKey = new MessageKey("RiskMessage", "PreventiveTotalValue");
  export const CorrectiveTotalValue: MessageKey = new MessageKey("RiskMessage", "CorrectiveTotalValue");
  export const ExportToPdf: MessageKey = new MessageKey("RiskMessage", "ExportToPdf");
  export const RiskManagementSettingsIsEmpty: MessageKey = new MessageKey("RiskMessage", "RiskManagementSettingsIsEmpty");
  export const GetRiskFromLibrary: MessageKey = new MessageKey("RiskMessage", "GetRiskFromLibrary");
  export const TotalRiskValue: MessageKey = new MessageKey("RiskMessage", "TotalRiskValue");
  export const TotalMeasuredRiskValue: MessageKey = new MessageKey("RiskMessage", "TotalMeasuredRiskValue");
  export const InvalidDocumentFormat: MessageKey = new MessageKey("RiskMessage", "InvalidDocumentFormat");
  export const InvalidProejctRiskDocumentFile: MessageKey = new MessageKey("RiskMessage", "InvalidProejctRiskDocumentFile");
  export const RiskRegister: MessageKey = new MessageKey("RiskMessage", "RiskRegister");
  export const RiskValuePercent: MessageKey = new MessageKey("RiskMessage", "RiskValuePercent");
  export const MeasuredRiskValuePercent: MessageKey = new MessageKey("RiskMessage", "MeasuredRiskValuePercent");
  export const ExportOnlyPercentToPdf: MessageKey = new MessageKey("RiskMessage", "ExportOnlyPercentToPdf");
  export const PreventiveReducedRiskValuePercent: MessageKey = new MessageKey("RiskMessage", "PreventiveReducedRiskValuePercent");
  export const CorrectiveReducedRiskValuePercent: MessageKey = new MessageKey("RiskMessage", "CorrectiveReducedRiskValuePercent");
  export const CostOfMeasurePercent: MessageKey = new MessageKey("RiskMessage", "CostOfMeasurePercent");
  export const ImportFromLibrary: MessageKey = new MessageKey("RiskMessage", "ImportFromLibrary");
  export const ImportFromProtocolPoints: MessageKey = new MessageKey("RiskMessage", "ImportFromProtocolPoints");
  export const Risks: MessageKey = new MessageKey("RiskMessage", "Risks");
  export const Chances: MessageKey = new MessageKey("RiskMessage", "Chances");
  export const ActiveRisks: MessageKey = new MessageKey("RiskMessage", "ActiveRisks");
  export const ActiveChances: MessageKey = new MessageKey("RiskMessage", "ActiveChances");
  export const RisksAndChances: MessageKey = new MessageKey("RiskMessage", "RisksAndChances");
  export const TotalChanceValue: MessageKey = new MessageKey("RiskMessage", "TotalChanceValue");
  export const TotalMeasuredChanceValue: MessageKey = new MessageKey("RiskMessage", "TotalMeasuredChanceValue");
  export const Escalated: MessageKey = new MessageKey("RiskMessage", "Escalated");
  export const OnlyEscalatedRiskCanDeescalte: MessageKey = new MessageKey("RiskMessage", "OnlyEscalatedRiskCanDeescalte");
  export const ThereIsNotAnyEscalationTo0: MessageKey = new MessageKey("RiskMessage", "ThereIsNotAnyEscalationTo0");
  export const ParentPortfolioNotFound: MessageKey = new MessageKey("RiskMessage", "ParentPortfolioNotFound");
  export const OpenRisks: MessageKey = new MessageKey("RiskMessage", "OpenRisks");
  export const RiskFromProtocolPoint0: MessageKey = new MessageKey("RiskMessage", "RiskFromProtocolPoint0");
}

export namespace RiskOperation {
  export const CreateRisk : Operations.ConstructSymbol_From<RiskEntity, Project.IDomainEntity> = registerSymbol("Operation", "RiskOperation.CreateRisk");
  export const CreateRiskFromProtocolPoint : Operations.ConstructSymbol_From<RiskEntity, Protocol.ProtocolPointEntity> = registerSymbol("Operation", "RiskOperation.CreateRiskFromProtocolPoint");
  export const CreateRiskFromMilestone : Operations.ConstructSymbol_From<RiskEntity, Protocol.MilestoneEntity> = registerSymbol("Operation", "RiskOperation.CreateRiskFromMilestone");
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<RiskEntity, RiskEntity> = registerSymbol("Operation", "RiskOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<RiskEntity> = registerSymbol("Operation", "RiskOperation.Save");
  export const Escalate : Operations.ExecuteSymbol<RiskEntity> = registerSymbol("Operation", "RiskOperation.Escalate");
  export const Deescalate : Operations.ExecuteSymbol<RiskEntity> = registerSymbol("Operation", "RiskOperation.Deescalate");
  export const Delete : Operations.DeleteSymbol<RiskEntity> = registerSymbol("Operation", "RiskOperation.Delete");
}

export const RiskOrigin: EnumType<RiskOrigin> = new EnumType<RiskOrigin>("RiskOrigin");
export type RiskOrigin =
  "Internal" |
  "External";

export const RiskPriorityType: EnumType<RiskPriorityType> = new EnumType<RiskPriorityType>("RiskPriorityType");
export type RiskPriorityType =
  "Low" |
  "Medium" |
  "High" |
  "VeryHigh";

export const RiskRangeEmbedded: Type<RiskRangeEmbedded> = new Type<RiskRangeEmbedded>("RiskRangeEmbedded");
export interface RiskRangeEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskRangeEmbedded";
  name: string | null;
  minValue: number;
  maxValue: number;
}

export const RiskStatusType: EnumType<RiskStatusType> = new EnumType<RiskStatusType>("RiskStatusType");
export type RiskStatusType =
  "Active" |
  "Inactive" |
  "Draft";

export const RiskTemplateEntity: Type<RiskTemplateEntity> = new Type<RiskTemplateEntity>("RiskTemplate");
export interface RiskTemplateEntity extends Entities.Entity {
  Type: "RiskTemplate";
  domain: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  template: Entities.Lite<Word.WordTemplateEntity>;
  onlyPercentTemplate: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace RiskTemplateOperation {
  export const Save : Operations.ExecuteSymbol<RiskTemplateEntity> = registerSymbol("Operation", "RiskTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskTemplateEntity> = registerSymbol("Operation", "RiskTemplateOperation.Delete");
}

export const RiskType: EnumType<RiskType> = new EnumType<RiskType>("RiskType");
export type RiskType =
  "Risk" |
  "Chance" |
  "Issue";

