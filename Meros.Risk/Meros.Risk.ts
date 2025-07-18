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

export const ProjectRiskEntity: Type<ProjectRiskEntity> = new Type<ProjectRiskEntity>("ProjectRisk");
export interface ProjectRiskEntity extends Entities.Entity {
  Type: "ProjectRisk";
  project: Entities.Lite<Project.IProject>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  riskLibrary: Entities.Lite<RiskLibraryEntity> | null;
  date: string /*DateOnly*/;
  riskNumber: number | null;
  title: string;
  type: RiskType;
  origin: RiskOrigin;
  riskReporter: Entities.Lite<Project.IProjectMember> | null;
  pESTELCategory: PESTELCategoryType;
  riskDescription: string | null;
  causeDescription: string | null;
  impactDescription: string | null;
  riskOwner: Entities.Lite<Project.IProjectMember> | null;
  impactOnTime: boolean;
  impactOnBudget: boolean;
  impactOnQuality: boolean;
  status: RiskStatusType;
  probability: number | null;
  impact: number | null;
  category: Entities.Lite<RiskCategoryEntity> | null;
  preventive: ProjectRiskMeasureEmbedded | null;
  corrective: ProjectRiskMeasureEmbedded | null;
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

export const ProjectRiskMeasureEmbedded: Type<ProjectRiskMeasureEmbedded> = new Type<ProjectRiskMeasureEmbedded>("ProjectRiskMeasureEmbedded");
export interface ProjectRiskMeasureEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectRiskMeasureEmbedded";
  measureDescription: string;
  reducedRiskValue: number;
  costsInPD: number;
}

export namespace ProjectRiskMessage {
  export const RiskManagement: MessageKey = new MessageKey("ProjectRiskMessage", "RiskManagement");
  export const RiskIdentification: MessageKey = new MessageKey("ProjectRiskMessage", "RiskIdentification");
  export const RiskAssessment: MessageKey = new MessageKey("ProjectRiskMessage", "RiskAssessment");
  export const PlanningOfMeasures: MessageKey = new MessageKey("ProjectRiskMessage", "PlanningOfMeasures");
  export const MeasureEvaluation: MessageKey = new MessageKey("ProjectRiskMessage", "MeasureEvaluation");
  export const EvaluationBeforeMeasurments: MessageKey = new MessageKey("ProjectRiskMessage", "EvaluationBeforeMeasurments");
  export const EvaluationByMeasuers: MessageKey = new MessageKey("ProjectRiskMessage", "EvaluationByMeasuers");
  export const ImpactValue: MessageKey = new MessageKey("ProjectRiskMessage", "ImpactValue");
  export const RiskValue: MessageKey = new MessageKey("ProjectRiskMessage", "RiskValue");
  export const CostOfMeasure: MessageKey = new MessageKey("ProjectRiskMessage", "CostOfMeasure");
  export const MeasuredImpactValue: MessageKey = new MessageKey("ProjectRiskMessage", "MeasuredImpactValue");
  export const MeasuredRiskValue: MessageKey = new MessageKey("ProjectRiskMessage", "MeasuredRiskValue");
  export const MeasureDescription: MessageKey = new MessageKey("ProjectRiskMessage", "MeasureDescription");
  export const MeasureIsNotDefined: MessageKey = new MessageKey("ProjectRiskMessage", "MeasureIsNotDefined");
  export const PreventiveMeasureCost: MessageKey = new MessageKey("ProjectRiskMessage", "PreventiveMeasureCost");
  export const CorrectiveMeasureCost: MessageKey = new MessageKey("ProjectRiskMessage", "CorrectiveMeasureCost");
  export const ReducedRiskValue: MessageKey = new MessageKey("ProjectRiskMessage", "ReducedRiskValue");
  export const ReducedRiskPercent: MessageKey = new MessageKey("ProjectRiskMessage", "ReducedRiskPercent");
  export const PreventiveTotalValue: MessageKey = new MessageKey("ProjectRiskMessage", "PreventiveTotalValue");
  export const CorrectiveTotalValue: MessageKey = new MessageKey("ProjectRiskMessage", "CorrectiveTotalValue");
  export const ExportToPdf: MessageKey = new MessageKey("ProjectRiskMessage", "ExportToPdf");
  export const RiskManagementSettingsIsEmpty: MessageKey = new MessageKey("ProjectRiskMessage", "RiskManagementSettingsIsEmpty");
  export const GetRiskFromLibrary: MessageKey = new MessageKey("ProjectRiskMessage", "GetRiskFromLibrary");
  export const TotalRiskValue: MessageKey = new MessageKey("ProjectRiskMessage", "TotalRiskValue");
  export const TotalMeasuredRiskValue: MessageKey = new MessageKey("ProjectRiskMessage", "TotalMeasuredRiskValue");
  export const InvalidDocumentFormat: MessageKey = new MessageKey("ProjectRiskMessage", "InvalidDocumentFormat");
  export const InvalidProejctRiskDocumentFile: MessageKey = new MessageKey("ProjectRiskMessage", "InvalidProejctRiskDocumentFile");
  export const RiskRegister: MessageKey = new MessageKey("ProjectRiskMessage", "RiskRegister");
  export const RiskValuePercent: MessageKey = new MessageKey("ProjectRiskMessage", "RiskValuePercent");
  export const MeasuredRiskValuePercent: MessageKey = new MessageKey("ProjectRiskMessage", "MeasuredRiskValuePercent");
  export const ExportOnlyPercentToPdf: MessageKey = new MessageKey("ProjectRiskMessage", "ExportOnlyPercentToPdf");
  export const PreventiveReducedRiskValuePercent: MessageKey = new MessageKey("ProjectRiskMessage", "PreventiveReducedRiskValuePercent");
  export const CorrectiveReducedRiskValuePercent: MessageKey = new MessageKey("ProjectRiskMessage", "CorrectiveReducedRiskValuePercent");
  export const CostOfMeasurePercent: MessageKey = new MessageKey("ProjectRiskMessage", "CostOfMeasurePercent");
  export const ImportFromLibrary: MessageKey = new MessageKey("ProjectRiskMessage", "ImportFromLibrary");
  export const ImportFromProtocolPoints: MessageKey = new MessageKey("ProjectRiskMessage", "ImportFromProtocolPoints");
  export const Risks: MessageKey = new MessageKey("ProjectRiskMessage", "Risks");
  export const Chances: MessageKey = new MessageKey("ProjectRiskMessage", "Chances");
  export const ActiveRisks: MessageKey = new MessageKey("ProjectRiskMessage", "ActiveRisks");
  export const ActiveChances: MessageKey = new MessageKey("ProjectRiskMessage", "ActiveChances");
  export const RisksAndChances: MessageKey = new MessageKey("ProjectRiskMessage", "RisksAndChances");
  export const TotalChanceValue: MessageKey = new MessageKey("ProjectRiskMessage", "TotalChanceValue");
  export const TotalMeasuredChanceValue: MessageKey = new MessageKey("ProjectRiskMessage", "TotalMeasuredChanceValue");
  export const Escalated: MessageKey = new MessageKey("ProjectRiskMessage", "Escalated");
}

export const ProjectRiskMixin: Type<ProjectRiskMixin> = new Type<ProjectRiskMixin>("ProjectRiskMixin");
export interface ProjectRiskMixin extends Entities.MixinEntity {
  Type: "ProjectRiskMixin";
  riskManagement: RiskManagementEmbedded | null;
}

export const ProjectRiskModel: Type<ProjectRiskModel> = new Type<ProjectRiskModel>("ProjectRiskModel");
export interface ProjectRiskModel extends Entities.ModelEntity {
  Type: "ProjectRiskModel";
  project: Entities.Lite<Project.ProjectEntity>;
}

export namespace ProjectRiskOperation {
  export const CreateProjectRiskFromProject : Operations.ConstructSymbol_From<ProjectRiskEntity, Project.IProject> = registerSymbol("Operation", "ProjectRiskOperation.CreateProjectRiskFromProject");
  export const CreateRiskFromProtocolPoint : Operations.ConstructSymbol_From<ProjectRiskEntity, Protocol.ProtocolPointEntity> = registerSymbol("Operation", "ProjectRiskOperation.CreateRiskFromProtocolPoint");
  export const CreateRiskFromMilestone : Operations.ConstructSymbol_From<ProjectRiskEntity, Protocol.MilestoneEntity> = registerSymbol("Operation", "ProjectRiskOperation.CreateRiskFromMilestone");
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<ProjectRiskEntity, ProjectRiskEntity> = registerSymbol("Operation", "ProjectRiskOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<ProjectRiskEntity> = registerSymbol("Operation", "ProjectRiskOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRiskEntity> = registerSymbol("Operation", "ProjectRiskOperation.Delete");
}

export const ProjectRiskTemplateEntity: Type<ProjectRiskTemplateEntity> = new Type<ProjectRiskTemplateEntity>("ProjectRiskTemplate");
export interface ProjectRiskTemplateEntity extends Entities.Entity {
  Type: "ProjectRiskTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  template: Entities.Lite<Word.WordTemplateEntity>;
  onlyPercentTemplate: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ProjectRiskTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectRiskTemplateEntity> = registerSymbol("Operation", "ProjectRiskTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRiskTemplateEntity> = registerSymbol("Operation", "ProjectRiskTemplateOperation.Delete");
}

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

export const RiskEscalationEmbedded: Type<RiskEscalationEmbedded> = new Type<RiskEscalationEmbedded>("RiskEscalationEmbedded");
export interface RiskEscalationEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskEscalationEmbedded";
  from: Entities.Lite<Project.IProject>;
  to: Entities.Lite<Project.IProject>;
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
  export const CreateRiskLibraryFromProjectRisk : Operations.ConstructSymbol_From<RiskLibraryEntity, ProjectRiskEntity> = registerSymbol("Operation", "RiskLibraryOperation.CreateRiskLibraryFromProjectRisk");
  export const Save : Operations.ExecuteSymbol<RiskLibraryEntity> = registerSymbol("Operation", "RiskLibraryOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskLibraryEntity> = registerSymbol("Operation", "RiskLibraryOperation.Delete");
}

export const RiskManagementEmbedded: Type<RiskManagementEmbedded> = new Type<RiskManagementEmbedded>("RiskManagementEmbedded");
export interface RiskManagementEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskManagementEmbedded";
  riskManager: Entities.Lite<Authorization.UserEntity>;
  projectOverallValue: number;
  riskCategoryTable: Entities.Lite<RiskCategoryTableEntity> | null;
  chanceCategoryTable: Entities.Lite<RiskCategoryTableEntity> | null;
}

export const RiskMeasureType: EnumType<RiskMeasureType> = new EnumType<RiskMeasureType>("RiskMeasureType");
export type RiskMeasureType =
  "Preventive" |
  "Corrective";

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

export const RiskType: EnumType<RiskType> = new EnumType<RiskType>("RiskType");
export type RiskType =
  "Risk" |
  "Chance" |
  "Issue";

