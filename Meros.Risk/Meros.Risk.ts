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


export const MilestoneRiskMixin = new Type<MilestoneRiskMixin>("MilestoneRiskMixin");
export interface MilestoneRiskMixin extends Entities.MixinEntity {
  Type: "MilestoneRiskMixin";
  addToRisk: boolean;
}

export const PESTELCategoryType = new EnumType<PESTELCategoryType>("PESTELCategoryType");
export type PESTELCategoryType =
  "Political" |
  "Econimical" |
  "Social" |
  "Technical" |
  "Ecological" |
  "Legal";

export const ProjectRiskEntity = new Type<ProjectRiskEntity>("ProjectRisk");
export interface ProjectRiskEntity extends Entities.Entity {
  Type: "ProjectRisk";
  project: Entities.Lite<Project.ProjectEntity>;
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
}

export const ProjectRiskMeasureEmbedded = new Type<ProjectRiskMeasureEmbedded>("ProjectRiskMeasureEmbedded");
export interface ProjectRiskMeasureEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectRiskMeasureEmbedded";
  measureDescription: string;
  reducedRiskValue: number;
  costsInPD: number;
}

export module ProjectRiskMessage {
  export const RiskManagement = new MessageKey("ProjectRiskMessage", "RiskManagement");
  export const RiskIdentification = new MessageKey("ProjectRiskMessage", "RiskIdentification");
  export const RiskAssessment = new MessageKey("ProjectRiskMessage", "RiskAssessment");
  export const PlanningOfMeasures = new MessageKey("ProjectRiskMessage", "PlanningOfMeasures");
  export const MeasureEvaluation = new MessageKey("ProjectRiskMessage", "MeasureEvaluation");
  export const EvaluationBeforeMeasurments = new MessageKey("ProjectRiskMessage", "EvaluationBeforeMeasurments");
  export const EvaluationByMeasuers = new MessageKey("ProjectRiskMessage", "EvaluationByMeasuers");
  export const ImpactValue = new MessageKey("ProjectRiskMessage", "ImpactValue");
  export const RiskValue = new MessageKey("ProjectRiskMessage", "RiskValue");
  export const CostOfMeasure = new MessageKey("ProjectRiskMessage", "CostOfMeasure");
  export const MeasuredImpactValue = new MessageKey("ProjectRiskMessage", "MeasuredImpactValue");
  export const MeasuredRiskValue = new MessageKey("ProjectRiskMessage", "MeasuredRiskValue");
  export const MeasureDescription = new MessageKey("ProjectRiskMessage", "MeasureDescription");
  export const MeasureIsNotDefined = new MessageKey("ProjectRiskMessage", "MeasureIsNotDefined");
  export const PreventiveMeasureCost = new MessageKey("ProjectRiskMessage", "PreventiveMeasureCost");
  export const CorrectiveMeasureCost = new MessageKey("ProjectRiskMessage", "CorrectiveMeasureCost");
  export const ReducedRiskValue = new MessageKey("ProjectRiskMessage", "ReducedRiskValue");
  export const ReducedRiskPercent = new MessageKey("ProjectRiskMessage", "ReducedRiskPercent");
  export const PreventiveTotalValue = new MessageKey("ProjectRiskMessage", "PreventiveTotalValue");
  export const CorrectiveTotalValue = new MessageKey("ProjectRiskMessage", "CorrectiveTotalValue");
  export const ExportToPdf = new MessageKey("ProjectRiskMessage", "ExportToPdf");
  export const RiskManagementSettingsIsEmpty = new MessageKey("ProjectRiskMessage", "RiskManagementSettingsIsEmpty");
  export const GetRiskFromLibrary = new MessageKey("ProjectRiskMessage", "GetRiskFromLibrary");
  export const TotalRiskValue = new MessageKey("ProjectRiskMessage", "TotalRiskValue");
  export const TotalMeasuredRiskValue = new MessageKey("ProjectRiskMessage", "TotalMeasuredRiskValue");
  export const InvalidDocumentFormat = new MessageKey("ProjectRiskMessage", "InvalidDocumentFormat");
  export const InvalidProejctRiskDocumentFile = new MessageKey("ProjectRiskMessage", "InvalidProejctRiskDocumentFile");
  export const PD = new MessageKey("ProjectRiskMessage", "PD");
  export const RiskRegister = new MessageKey("ProjectRiskMessage", "RiskRegister");
  export const RiskValuePercent = new MessageKey("ProjectRiskMessage", "RiskValuePercent");
  export const MeasuredRiskValuePercent = new MessageKey("ProjectRiskMessage", "MeasuredRiskValuePercent");
  export const ExportOnlyPercentToPdf = new MessageKey("ProjectRiskMessage", "ExportOnlyPercentToPdf");
  export const PreventiveReducedRiskValuePercent = new MessageKey("ProjectRiskMessage", "PreventiveReducedRiskValuePercent");
  export const CorrectiveReducedRiskValuePercent = new MessageKey("ProjectRiskMessage", "CorrectiveReducedRiskValuePercent");
  export const CostOfMeasurePercent = new MessageKey("ProjectRiskMessage", "CostOfMeasurePercent");
  export const ImportFromLibrary = new MessageKey("ProjectRiskMessage", "ImportFromLibrary");
  export const ImportFromProtocolPoints = new MessageKey("ProjectRiskMessage", "ImportFromProtocolPoints");
  export const Risks = new MessageKey("ProjectRiskMessage", "Risks");
  export const Chances = new MessageKey("ProjectRiskMessage", "Chances");
  export const ActiveRisks = new MessageKey("ProjectRiskMessage", "ActiveRisks");
  export const ActiveChances = new MessageKey("ProjectRiskMessage", "ActiveChances");
  export const RisksAndChances = new MessageKey("ProjectRiskMessage", "RisksAndChances");
  export const TotalChanceValue = new MessageKey("ProjectRiskMessage", "TotalChanceValue");
  export const TotalMeasuredChanceValue = new MessageKey("ProjectRiskMessage", "TotalMeasuredChanceValue");
}

export const ProjectRiskMixin = new Type<ProjectRiskMixin>("ProjectRiskMixin");
export interface ProjectRiskMixin extends Entities.MixinEntity {
  Type: "ProjectRiskMixin";
  riskManagement: RiskManagementEmbedded | null;
}

export const ProjectRiskModel = new Type<ProjectRiskModel>("ProjectRiskModel");
export interface ProjectRiskModel extends Entities.ModelEntity {
  Type: "ProjectRiskModel";
  project: Entities.Lite<Project.ProjectEntity>;
}

export module ProjectRiskOperation {
  export const CreateProjectRiskFromProject : Operations.ConstructSymbol_From<ProjectRiskEntity, Project.ProjectEntity> = registerSymbol("Operation", "ProjectRiskOperation.CreateProjectRiskFromProject");
  export const CreateRiskFromProtocolPoint : Operations.ConstructSymbol_From<ProjectRiskEntity, Protocol.ProtocolPointEntity> = registerSymbol("Operation", "ProjectRiskOperation.CreateRiskFromProtocolPoint");
  export const CreateRiskFromMilestone : Operations.ConstructSymbol_From<ProjectRiskEntity, Protocol.MilestoneEntity> = registerSymbol("Operation", "ProjectRiskOperation.CreateRiskFromMilestone");
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<ProjectRiskEntity, ProjectRiskEntity> = registerSymbol("Operation", "ProjectRiskOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<ProjectRiskEntity> = registerSymbol("Operation", "ProjectRiskOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRiskEntity> = registerSymbol("Operation", "ProjectRiskOperation.Delete");
}

export const ProjectRiskTemplateEntity = new Type<ProjectRiskTemplateEntity>("ProjectRiskTemplate");
export interface ProjectRiskTemplateEntity extends Entities.Entity {
  Type: "ProjectRiskTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  template: Entities.Lite<Word.WordTemplateEntity>;
  onlyPercentTemplate: Entities.Lite<Word.WordTemplateEntity>;
}

export module ProjectRiskTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectRiskTemplateEntity> = registerSymbol("Operation", "ProjectRiskTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRiskTemplateEntity> = registerSymbol("Operation", "ProjectRiskTemplateOperation.Delete");
}

export const ProtocolRiskMixin = new Type<ProtocolRiskMixin>("ProtocolRiskMixin");
export interface ProtocolRiskMixin extends Entities.MixinEntity {
  Type: "ProtocolRiskMixin";
  risk: boolean;
}

export const RiskAssessmentHistoryEmbedded = new Type<RiskAssessmentHistoryEmbedded>("RiskAssessmentHistoryEmbedded");
export interface RiskAssessmentHistoryEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskAssessmentHistoryEmbedded";
  date: string /*DateTime*/;
  probability: number | null;
  impact: number | null;
}

export const RiskCategoryEntity = new Type<RiskCategoryEntity>("RiskCategory");
export interface RiskCategoryEntity extends Entities.Entity {
  Type: "RiskCategory";
  table: Entities.Lite<RiskCategoryTableEntity>;
  name: string;
  color: string;
  fontColor: string | null;
  order: number;
}

export const RiskCategoryLiteModel = new Type<RiskCategoryLiteModel>("RiskCategoryLiteModel");
export interface RiskCategoryLiteModel extends Entities.ModelEntity {
  Type: "RiskCategoryLiteModel";
  name: string;
  color: string;
}

export module RiskCategoryOperation {
  export const Save : Operations.ExecuteSymbol<RiskCategoryEntity> = registerSymbol("Operation", "RiskCategoryOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskCategoryEntity> = registerSymbol("Operation", "RiskCategoryOperation.Delete");
}

export const RiskCategoryTableEntity = new Type<RiskCategoryTableEntity>("RiskCategoryTable");
export interface RiskCategoryTableEntity extends Entities.Entity {
  Type: "RiskCategoryTable";
  name: string;
  impactRanges: Entities.MList<RiskRangeEmbedded>;
  probabilityRanges: Entities.MList<RiskRangeEmbedded>;
  categories: Entities.MList<RiskCategoryEntity>;
  cells: Entities.MList<RiskCellEmbedded>;
}

export module RiskCategoryTableMessage {
  export const Probability = new MessageKey("RiskCategoryTableMessage", "Probability");
  export const Impact = new MessageKey("RiskCategoryTableMessage", "Impact");
  export const AtLeastOneImpactRangeIsRequired = new MessageKey("RiskCategoryTableMessage", "AtLeastOneImpactRangeIsRequired");
  export const AtLeastOneProbabilityRangeIsRequired = new MessageKey("RiskCategoryTableMessage", "AtLeastOneProbabilityRangeIsRequired");
  export const AtLeastOneRiskCategoryIsRequired = new MessageKey("RiskCategoryTableMessage", "AtLeastOneRiskCategoryIsRequired");
  export const TheMinValueOfFirstRangeShouldBeZero = new MessageKey("RiskCategoryTableMessage", "TheMinValueOfFirstRangeShouldBeZero");
  export const TheMaxValueOfLastRangeShouldBeOneHundred = new MessageKey("RiskCategoryTableMessage", "TheMaxValueOfLastRangeShouldBeOneHundred");
  export const TheMinValueShouldBeEqualToTheMaxValueOfPreviousRangePlusOne = new MessageKey("RiskCategoryTableMessage", "TheMinValueShouldBeEqualToTheMaxValueOfPreviousRangePlusOne");
  export const CalculateCategories = new MessageKey("RiskCategoryTableMessage", "CalculateCategories");
  export const MaxValueCannotBeSmallerThanMinValue = new MessageKey("RiskCategoryTableMessage", "MaxValueCannotBeSmallerThanMinValue");
  export const ModifyingUsedRiskCategoryTableIsNotAllowed = new MessageKey("RiskCategoryTableMessage", "ModifyingUsedRiskCategoryTableIsNotAllowed");
}

export module RiskCategoryTableOperation {
  export const Clone : Operations.ConstructSymbol_From<RiskCategoryTableEntity, RiskCategoryTableEntity> = registerSymbol("Operation", "RiskCategoryTableOperation.Clone");
  export const Save : Operations.ExecuteSymbol<RiskCategoryTableEntity> = registerSymbol("Operation", "RiskCategoryTableOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskCategoryTableEntity> = registerSymbol("Operation", "RiskCategoryTableOperation.Delete");
}

export const RiskCellEmbedded = new Type<RiskCellEmbedded>("RiskCellEmbedded");
export interface RiskCellEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskCellEmbedded";
  impact: number;
  probability: number;
  category: number;
}

export const RiskLibraryEntity = new Type<RiskLibraryEntity>("RiskLibrary");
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

export module RiskLibraryOperation {
  export const CreateRiskLibraryFromProjectRisk : Operations.ConstructSymbol_From<RiskLibraryEntity, ProjectRiskEntity> = registerSymbol("Operation", "RiskLibraryOperation.CreateRiskLibraryFromProjectRisk");
  export const Save : Operations.ExecuteSymbol<RiskLibraryEntity> = registerSymbol("Operation", "RiskLibraryOperation.Save");
  export const Delete : Operations.DeleteSymbol<RiskLibraryEntity> = registerSymbol("Operation", "RiskLibraryOperation.Delete");
}

export const RiskManagementEmbedded = new Type<RiskManagementEmbedded>("RiskManagementEmbedded");
export interface RiskManagementEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskManagementEmbedded";
  riskManager: Entities.Lite<Authorization.UserEntity>;
  projectOverallValue: number;
  riskCategoryTable: Entities.Lite<RiskCategoryTableEntity> | null;
  chanceCategoryTable: Entities.Lite<RiskCategoryTableEntity> | null;
}

export const RiskMeasureType = new EnumType<RiskMeasureType>("RiskMeasureType");
export type RiskMeasureType =
  "Preventive" |
  "Corrective";

export const RiskOrigin = new EnumType<RiskOrigin>("RiskOrigin");
export type RiskOrigin =
  "Internal" |
  "External";

export const RiskPriorityType = new EnumType<RiskPriorityType>("RiskPriorityType");
export type RiskPriorityType =
  "Low" |
  "Medium" |
  "High" |
  "VeryHigh";

export const RiskRangeEmbedded = new Type<RiskRangeEmbedded>("RiskRangeEmbedded");
export interface RiskRangeEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskRangeEmbedded";
  name: string | null;
  minValue: number;
  maxValue: number;
}

export const RiskStatusType = new EnumType<RiskStatusType>("RiskStatusType");
export type RiskStatusType =
  "Active" |
  "Inactive" |
  "Draft";

export const RiskType = new EnumType<RiskType>("RiskType");
export type RiskType =
  "Risk" |
  "Chance";

