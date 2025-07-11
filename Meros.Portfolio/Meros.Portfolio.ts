//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


export const DocumentSensitivity: EnumType<DocumentSensitivity> = new EnumType<DocumentSensitivity>("DocumentSensitivity");
export type DocumentSensitivity =
  "Public" |
  "Basic" |
  "High";

export const EvaluationValue: EnumType<EvaluationValue> = new EnumType<EvaluationValue>("EvaluationValue");
export type EvaluationValue =
  "Low" |
  "LowMedium" |
  "Medium" |
  "MediumHight" |
  "Height";

export const FunnelEntryEntity: Type<FunnelEntryEntity> = new Type<FunnelEntryEntity>("FunnelEntry");
export interface FunnelEntryEntity extends Entities.Entity {
  Type: "FunnelEntry";
  customer: string;
  name: string;
  status: FunnelStatus;
  riskAssessment: Project.ProjectProgressType;
  priority: ProjectPriority;
}

export namespace FunnelEntryOperation {
  export const Save : Operations.ExecuteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.Save");
  export const MoveToProject : Operations.ExecuteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.MoveToProject");
  export const Delete : Operations.DeleteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.Delete");
}

export namespace FunnelMessage {
  export const IsNotAllowedOnStatus0: MessageKey = new MessageKey("FunnelMessage", "IsNotAllowedOnStatus0");
}

export const FunnelStatus: EnumType<FunnelStatus> = new EnumType<FunnelStatus>("FunnelStatus");
export type FunnelStatus =
  "Discussions" |
  "Opportunity" |
  "Offer" |
  "Approved";

export const PortfolioDimensionScoreEmbedded: Type<PortfolioDimensionScoreEmbedded> = new Type<PortfolioDimensionScoreEmbedded>("PortfolioDimensionScoreEmbedded");
export interface PortfolioDimensionScoreEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioDimensionScoreEmbedded";
  dimension: Entities.Lite<PortfolioEvaluationDimensionEntity>;
  score: number | null;
}

export const PortfolioDirectingGroupMemberEmbedded: Type<PortfolioDirectingGroupMemberEmbedded> = new Type<PortfolioDirectingGroupMemberEmbedded>("PortfolioDirectingGroupMemberEmbedded");
export interface PortfolioDirectingGroupMemberEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioDirectingGroupMemberEmbedded";
  member: Entities.Lite<Authorization.UserEntity>;
  isChair: boolean;
}

export const PortfolioEntity: Type<PortfolioEntity> = new Type<PortfolioEntity>("Portfolio");
export interface PortfolioEntity extends Entities.Entity, Project.IProjectRisk {
  Type: "Portfolio";
  name: string;
  responsible: Entities.Lite<Authorization.UserEntity>;
  averageDailyRate: number;
  projects: Entities.MList<PortfolioProjectEmbedded>;
  steeringCommittee: Entities.MList<PortfolioSteeringCommitteeMemberEmbedded>;
  criterias: Entities.MList<PortfolioEvaluationCriteriaValueEmbedded>;
}

export const PortfolioEvaluationCriteriaEntity: Type<PortfolioEvaluationCriteriaEntity> = new Type<PortfolioEvaluationCriteriaEntity>("PortfolioEvaluationCriteria");
export interface PortfolioEvaluationCriteriaEntity extends Entities.Entity {
  Type: "PortfolioEvaluationCriteria";
  dimension: Entities.Lite<PortfolioEvaluationDimensionEntity> | null;
  subCategory: string | null;
  name: string;
  order: number;
  weight: number;
  reverse: boolean;
}

export const PortfolioEvaluationCriteriaValueEmbedded: Type<PortfolioEvaluationCriteriaValueEmbedded> = new Type<PortfolioEvaluationCriteriaValueEmbedded>("PortfolioEvaluationCriteriaValueEmbedded");
export interface PortfolioEvaluationCriteriaValueEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioEvaluationCriteriaValueEmbedded";
  criteria: Entities.Lite<PortfolioEvaluationCriteriaEntity>;
  value: EvaluationValue | null;
}

export const PortfolioEvaluationDimensionEntity: Type<PortfolioEvaluationDimensionEntity> = new Type<PortfolioEvaluationDimensionEntity>("PortfolioEvaluationDimension");
export interface PortfolioEvaluationDimensionEntity extends Entities.Entity {
  Type: "PortfolioEvaluationDimension";
  globalConfiguration: Entities.Lite<PortfolioGlobalConfigurationEntity> | null;
  name: string;
  description: string | null;
  weight: number;
  order: number;
  evaluationCriterias: Entities.MList<PortfolioEvaluationCriteriaEntity>;
}

export const PortfolioGlobalConfigurationEntity: Type<PortfolioGlobalConfigurationEntity> = new Type<PortfolioGlobalConfigurationEntity>("PortfolioGlobalConfiguration");
export interface PortfolioGlobalConfigurationEntity extends Entities.Entity {
  Type: "PortfolioGlobalConfiguration";
  unique: boolean;
  directingGroupMembers: Entities.MList<PortfolioDirectingGroupMemberEmbedded>;
  evaluationDimensions: Entities.MList<PortfolioEvaluationDimensionEntity>;
}

export namespace PortfolioGlobalConfigurationOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioGlobalConfigurationEntity> = registerSymbol("Operation", "PortfolioGlobalConfigurationOperation.Save");
}

export namespace PortfolioOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Save");
  export const Delete : Operations.DeleteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Delete");
}

export const PortfolioProjectEmbedded: Type<PortfolioProjectEmbedded> = new Type<PortfolioProjectEmbedded>("PortfolioProjectEmbedded");
export interface PortfolioProjectEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioProjectEmbedded";
  project: Entities.Lite<Entities.Entity>;
  priority: ProjectPriority;
  category: Entities.Lite<ProjectCategoryEntity>;
  value: number;
  complexity: number;
}

export namespace PortfolioQuery {
  export const PortfolioProjectStatusReports: QueryKey = new QueryKey("PortfolioQuery", "PortfolioProjectStatusReports");
}

export const PortfolioSteeringCommitteeMemberEmbedded: Type<PortfolioSteeringCommitteeMemberEmbedded> = new Type<PortfolioSteeringCommitteeMemberEmbedded>("PortfolioSteeringCommitteeMemberEmbedded");
export interface PortfolioSteeringCommitteeMemberEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioSteeringCommitteeMemberEmbedded";
  member: Entities.Lite<Authorization.UserEntity>;
  isManager: boolean;
}

export const ProjectCategoryEntity: Type<ProjectCategoryEntity> = new Type<ProjectCategoryEntity>("ProjectCategory");
export interface ProjectCategoryEntity extends Entities.Entity {
  Type: "ProjectCategory";
  name: string;
}

export namespace ProjectCategoryOperation {
  export const Save : Operations.ExecuteSymbol<ProjectCategoryEntity> = registerSymbol("Operation", "ProjectCategoryOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectCategoryEntity> = registerSymbol("Operation", "ProjectCategoryOperation.Delete");
}

export const ProjectDeliveryType: EnumType<ProjectDeliveryType> = new EnumType<ProjectDeliveryType>("ProjectDeliveryType");
export type ProjectDeliveryType =
  "InHouse" |
  "Outsourced" |
  "Mix" |
  "NotKnown";

export namespace ProjectInitiationMessage {
  export const ProjectTitlePlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "ProjectTitlePlaceholder");
  export const InitiatorPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "InitiatorPlaceholder");
  export const OrganizationUnitPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "OrganizationUnitPlaceholder");
  export const ProjectOwnerPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "ProjectOwnerPlaceholder");
  export const DateOfRequestPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "DateOfRequestPlaceholder");
  export const SolutionProviderPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "SolutionProviderPlaceholder");
  export const ApprovingAuthorityPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "ApprovingAuthorityPlaceholder");
  export const EstimatedEffortPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "EstimatedEffortPlaceholder");
  export const TargetDeliveryDatePlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "TargetDeliveryDatePlaceholder");
  export const ContextSituationPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "ContextSituationPlaceholder");
  export const LegalBasisPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "LegalBasisPlaceholder");
  export const OutcomesPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "OutcomesPlaceholder");
  export const ImpactPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "ImpactPlaceholder");
  export const SuccessCriteriaPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "SuccessCriteriaPlaceholder");
  export const AssumptionsPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "AssumptionsPlaceholder");
  export const ConstraintsPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "ConstraintsPlaceholder");
  export const RisksPlaceholder: MessageKey = new MessageKey("ProjectInitiationMessage", "RisksPlaceholder");
  export const HighLevel: MessageKey = new MessageKey("ProjectInitiationMessage", "HighLevel");
  export const BusinessNeedProblemOpportunity: MessageKey = new MessageKey("ProjectInitiationMessage", "BusinessNeedProblemOpportunity");
}

export const ProjectInitiationRequestEntity: Type<ProjectInitiationRequestEntity> = new Type<ProjectInitiationRequestEntity>("ProjectInitiationRequest");
export interface ProjectInitiationRequestEntity extends Entities.Entity {
  Type: "ProjectInitiationRequest";
  state: ProjectInitiationRequestState;
  portfolio: Entities.Lite<PortfolioEntity> | null;
  projectManager: Entities.Lite<Authorization.UserEntity>;
  projectTitle: string;
  initiator: string;
  organizationUnit: string;
  projectOwner: string;
  dateOfRequest: string /*DateOnly*/ | null;
  solutionProvider: string;
  approvingAuthority: string;
  estimatedEffort: number;
  estimatedEffortComment: string;
  targetDeliveryDate: string /*DateOnly*/;
  typeOfDelivery: ProjectDeliveryType;
  contextSituation: string;
  legalBasis: string;
  outcomes: string;
  impact: string;
  successCriteria: string;
  assumptions: string;
  constraints: string;
  risks: string;
  rejectReason: string | null;
  sensitivity: DocumentSensitivity;
  version: string;
  evaluationCriteriaValues: Entities.MList<PortfolioEvaluationCriteriaValueEmbedded>;
  evaluationDimensionScores: Entities.MList<PortfolioDimensionScoreEmbedded>;
}

export namespace ProjectInitiationRequestOperation {
  export const Save : Operations.ExecuteSymbol<ProjectInitiationRequestEntity> = registerSymbol("Operation", "ProjectInitiationRequestOperation.Save");
  export const Request : Operations.ExecuteSymbol<ProjectInitiationRequestEntity> = registerSymbol("Operation", "ProjectInitiationRequestOperation.Request");
  export const StartEvaluation : Operations.ExecuteSymbol<ProjectInitiationRequestEntity> = registerSymbol("Operation", "ProjectInitiationRequestOperation.StartEvaluation");
  export const Approve : Operations.ExecuteSymbol<ProjectInitiationRequestEntity> = registerSymbol("Operation", "ProjectInitiationRequestOperation.Approve");
  export const Decline : Operations.ExecuteSymbol<ProjectInitiationRequestEntity> = registerSymbol("Operation", "ProjectInitiationRequestOperation.Decline");
  export const Retry : Operations.ExecuteSymbol<ProjectInitiationRequestEntity> = registerSymbol("Operation", "ProjectInitiationRequestOperation.Retry");
  export const Delete : Operations.DeleteSymbol<ProjectInitiationRequestEntity> = registerSymbol("Operation", "ProjectInitiationRequestOperation.Delete");
}

export const ProjectInitiationRequestState: EnumType<ProjectInitiationRequestState> = new EnumType<ProjectInitiationRequestState>("ProjectInitiationRequestState");
export type ProjectInitiationRequestState =
  "Draft" |
  "Requested" |
  "InEvaluation" |
  "Approved" |
  "Declined";

export const ProjectPriority: EnumType<ProjectPriority> = new EnumType<ProjectPriority>("ProjectPriority");
export type ProjectPriority =
  "Low" |
  "Medium" |
  "High";

