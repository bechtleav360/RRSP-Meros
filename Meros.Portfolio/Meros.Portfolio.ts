//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as StatusReport from '../Meros.StatusReport/Meros.StatusReport'


export const CapacityRoleEntity: Type<CapacityRoleEntity> = new Type<CapacityRoleEntity>("CapacityRole");
export interface CapacityRoleEntity extends Entities.Entity {
  Type: "CapacityRole";
  name: string;
}

export namespace CapacityRoleOperation {
  export const Save : Operations.ExecuteSymbol<CapacityRoleEntity> = registerSymbol("Operation", "CapacityRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<CapacityRoleEntity> = registerSymbol("Operation", "CapacityRoleOperation.Delete");
}

export const ChildObjectiveEmbedded: Type<ChildObjectiveEmbedded> = new Type<ChildObjectiveEmbedded>("ChildObjectiveEmbedded");
export interface ChildObjectiveEmbedded extends Entities.EmbeddedEntity {
  Type: "ChildObjectiveEmbedded";
  objective: Entities.Lite<ObjectiveEntity>;
  weight: number | null;
}

export const DocumentSensitivity: EnumType<DocumentSensitivity> = new EnumType<DocumentSensitivity>("DocumentSensitivity");
export type DocumentSensitivity =
  "Public" |
  "Basic" |
  "High";

export const EvaluationValue: EnumType<EvaluationValue> = new EnumType<EvaluationValue>("EvaluationValue");
export type EvaluationValue =
  "Low" |
  "MediumLow" |
  "Medium" |
  "MediumHigh" |
  "High";

export const InitiationRequestEntity: Type<InitiationRequestEntity> = new Type<InitiationRequestEntity>("InitiationRequest");
export interface InitiationRequestEntity extends Entities.Entity, Project.IDomainEntity {
  Type: "InitiationRequest";
  state: ProjectInitiationRequestState;
  type: InitiationRequestType;
  priority: number | null;
  portfolio: Entities.Lite<Project.PortfolioEntity> | null;
  parentProgramInitiationRequest: Entities.Lite<InitiationRequestEntity> | null;
  assignedProject: Entities.Lite<Project.ProjectEntity> | null;
  assignedProgram: Entities.Lite<Project.ProgramEntity> | null;
  manager: Entities.Lite<Authorization.UserEntity> | null;
  title: string;
  initiator: string | null;
  organizationUnit: string | null;
  owner: string | null;
  dateOfRequest: string /*DateOnly*/ | null;
  solutionProvider: string | null;
  approvingAuthority: string | null;
  estimatedEffort: number | null;
  estimatedEffortComment: string | null;
  targetDeliveryDate: string /*DateOnly*/ | null;
  typeOfDelivery: ProjectDeliveryType | null;
  contextSituation: string | null;
  legalBasis: string | null;
  outcomes: string | null;
  impact: string | null;
  successCriteria: string | null;
  assumptions: string | null;
  constraints: string | null;
  risks: string | null;
  declineReason: string | null;
  sensitivity: DocumentSensitivity | null;
  version: string;
  evaluationCriteriaValues: Entities.MList<PortfolioEvaluationCriteriaValueEmbedded>;
  evaluationDimensionScores: Entities.MList<PortfolioDimensionScoreEmbedded>;
  totalScore: number | null;
  averageDailyRate: number;
}

export namespace InitiationRequestOperation {
  export const Save : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Save");
  export const Request : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Request");
  export const StartEvaluation : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.StartEvaluation");
  export const FinishEvaluation : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.FinishEvaluation");
  export const Approve : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Approve");
  export const Decline : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Decline");
  export const Suspend : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Suspend");
  export const Retry : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Retry");
  export const CreateProgram : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.CreateProgram");
  export const CreateProject : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.CreateProject");
  export const SelectProject : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.SelectProject");
  export const Delete : Operations.DeleteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Delete");
}

export const InitiationRequestType: EnumType<InitiationRequestType> = new EnumType<InitiationRequestType>("InitiationRequestType");
export type InitiationRequestType =
  "StandaloneProject" |
  "Program" |
  "ProjectInsideProgram";

export const KeyResultEntity: Type<KeyResultEntity> = new Type<KeyResultEntity>("KeyResult");
export interface KeyResultEntity extends Entities.Entity {
  Type: "KeyResult";
  objective: Entities.Lite<ObjectiveEntity>;
  title: string;
  weight: number;
  order: number;
  description: string | null;
  targetDate: string /*DateOnly*/ | null;
  baseValue: number | null;
  targetValue: number | null;
  currentValue: number | null;
  progress: number | null;
  childObjectives: Entities.MList<ChildObjectiveEmbedded>;
  newChildObjectiveAdded: boolean;
}

export const KeyResultUpdateEmbedded: Type<KeyResultUpdateEmbedded> = new Type<KeyResultUpdateEmbedded>("KeyResultUpdateEmbedded");
export interface KeyResultUpdateEmbedded extends Entities.EmbeddedEntity {
  Type: "KeyResultUpdateEmbedded";
  keyResult: KeyResultEntity;
  progress: number | null;
  currentValue: number | null;
}

export const ObjectiveEntity: Type<ObjectiveEntity> = new Type<ObjectiveEntity>("Objective");
export interface ObjectiveEntity extends Entities.Entity {
  Type: "Objective";
  scope: Entities.Lite<Entities.Entity> | null;
  title: string;
  description: string | null;
  deadline: string /*DateOnly*/ | null;
  progress: number | null;
  acceptedBy: Entities.Lite<Authorization.UserEntity> | null;
  otherInformation: string | null;
  keyResults: Entities.MList<KeyResultEntity>;
  parentKeyResults: Entities.MList<Entities.Lite<KeyResultEntity>>;
}

export namespace ObjectiveOperation {
  export const Save : Operations.ExecuteSymbol<ObjectiveEntity> = registerSymbol("Operation", "ObjectiveOperation.Save");
  export const Delete : Operations.DeleteSymbol<ObjectiveEntity> = registerSymbol("Operation", "ObjectiveOperation.Delete");
}

export const PlanLevel: EnumType<PlanLevel> = new EnumType<PlanLevel>("PlanLevel");
export type PlanLevel =
  "SuperPortfolio" |
  "Portfolio" |
  "Program" |
  "Project" |
  "Epic" |
  "UseCase" |
  "Task" |
  "SubTask";

export const PlanLevelColorConfigEntity: Type<PlanLevelColorConfigEntity> = new Type<PlanLevelColorConfigEntity>("PlanLevelColorConfig");
export interface PlanLevelColorConfigEntity extends Entities.Entity {
  Type: "PlanLevelColorConfig";
  level: PlanLevel;
  colorHex: string;
}

export namespace PlanLevelColorConfigOperation {
  export const Save : Operations.ExecuteSymbol<PlanLevelColorConfigEntity> = registerSymbol("Operation", "PlanLevelColorConfigOperation.Save");
}

export const PlannedBudgetEntity: Type<PlannedBudgetEntity> = new Type<PlannedBudgetEntity>("PlannedBudget");
export interface PlannedBudgetEntity extends Entities.Entity {
  Type: "PlannedBudget";
  source: Entities.Lite<Entities.Entity>;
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

export const PlannedCapacityEntity: Type<PlannedCapacityEntity> = new Type<PlannedCapacityEntity>("PlannedCapacity");
export interface PlannedCapacityEntity extends Entities.Entity {
  Type: "PlannedCapacity";
  role: Entities.Lite<CapacityRoleEntity>;
  source: Entities.Lite<Entities.Entity> | null;
  parent: Entities.Lite<PlannedCapacityEntity> | null;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  capacityAmount: number;
}

export const PlannedCapacityLiteModel: Type<PlannedCapacityLiteModel> = new Type<PlannedCapacityLiteModel>("PlannedCapacityLiteModel");
export interface PlannedCapacityLiteModel extends Entities.ModelEntity {
  Type: "PlannedCapacityLiteModel";
  role: Entities.Lite<CapacityRoleEntity>;
  source: Entities.Lite<Entities.Entity> | null;
}

export namespace PlannedCapacityMessage {
  export const TheParentDoesNotHaveAnyPlannedCapacity: MessageKey = new MessageKey("PlannedCapacityMessage", "TheParentDoesNotHaveAnyPlannedCapacity");
  export const Allocated: MessageKey = new MessageKey("PlannedCapacityMessage", "Allocated");
}

export namespace PlannedCapacityOperation {
  export const Save : Operations.ExecuteSymbol<PlannedCapacityEntity> = registerSymbol("Operation", "PlannedCapacityOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlannedCapacityEntity> = registerSymbol("Operation", "PlannedCapacityOperation.Delete");
}

export const PlanningRolePlannedCapacityMixin: Type<PlanningRolePlannedCapacityMixin> = new Type<PlanningRolePlannedCapacityMixin>("PlanningRolePlannedCapacityMixin");
export interface PlanningRolePlannedCapacityMixin extends Entities.MixinEntity {
  Type: "PlanningRolePlannedCapacityMixin";
  capacity: Entities.Lite<PlannedCapacityEntity> | null;
}

export const PortfolioApprovalDetailEmbedded: Type<PortfolioApprovalDetailEmbedded> = new Type<PortfolioApprovalDetailEmbedded>("PortfolioApprovalDetailEmbedded");
export interface PortfolioApprovalDetailEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioApprovalDetailEmbedded";
  initiationRequest: Entities.Lite<InitiationRequestEntity>;
  portfolio: Entities.Lite<Project.PortfolioEntity>;
}

export const PortfolioApprovalEntity: Type<PortfolioApprovalEntity> = new Type<PortfolioApprovalEntity>("PortfolioApproval");
export interface PortfolioApprovalEntity extends Entities.Entity {
  Type: "PortfolioApproval";
  date: string /*DateTime*/;
  state: PortfolioApprovalState;
  participants: Entities.MList<Authorization.UserEntity>;
  initiationRequests: Entities.MList<PortfolioApprovalDetailEmbedded>;
  description: string | null;
}

export namespace PortfolioApprovalMessage {
  export const AllInitiationRequestsShouldBeApprovedDeclinedOrSuspended: MessageKey = new MessageKey("PortfolioApprovalMessage", "AllInitiationRequestsShouldBeApprovedDeclinedOrSuspended");
  export const InitiationRequestsListIsEmpty: MessageKey = new MessageKey("PortfolioApprovalMessage", "InitiationRequestsListIsEmpty");
}

export namespace PortfolioApprovalOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioApprovalEntity> = registerSymbol("Operation", "PortfolioApprovalOperation.Save");
  export const FinishApproval : Operations.ExecuteSymbol<PortfolioApprovalEntity> = registerSymbol("Operation", "PortfolioApprovalOperation.FinishApproval");
  export const Delete : Operations.DeleteSymbol<PortfolioApprovalEntity> = registerSymbol("Operation", "PortfolioApprovalOperation.Delete");
}

export const PortfolioApprovalState: EnumType<PortfolioApprovalState> = new EnumType<PortfolioApprovalState>("PortfolioApprovalState");
export type PortfolioApprovalState =
  "Open" |
  "Finished";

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

export const PortfolioEvaluationCriteriaEntity: Type<PortfolioEvaluationCriteriaEntity> = new Type<PortfolioEvaluationCriteriaEntity>("PortfolioEvaluationCriteria");
export interface PortfolioEvaluationCriteriaEntity extends Entities.Entity {
  Type: "PortfolioEvaluationCriteria";
  dimension: Entities.Lite<PortfolioEvaluationDimensionEntity> | null;
  subCategory: string | null;
  name: string;
  description: string | null;
  order: number;
  weight: number;
  reverse: boolean;
}

export const PortfolioEvaluationCriteriaValueEmbedded: Type<PortfolioEvaluationCriteriaValueEmbedded> = new Type<PortfolioEvaluationCriteriaValueEmbedded>("PortfolioEvaluationCriteriaValueEmbedded");
export interface PortfolioEvaluationCriteriaValueEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioEvaluationCriteriaValueEmbedded";
  criteria: Entities.Lite<PortfolioEvaluationCriteriaEntity>;
  dimension: Entities.Lite<PortfolioEvaluationDimensionEntity>;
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

export const PortfolioRelationshipEntity: Type<PortfolioRelationshipEntity> = new Type<PortfolioRelationshipEntity>("PortfolioRelationship");
export interface PortfolioRelationshipEntity extends Entities.Entity {
  Type: "PortfolioRelationship";
  source: Entities.Lite<Entities.Entity>;
  target: Entities.Lite<Entities.Entity>;
  type: PortfolioRelationshipType;
  description: string | null;
}

export namespace PortfolioRelationshipOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioRelationshipEntity> = registerSymbol("Operation", "PortfolioRelationshipOperation.Save");
  export const Delete : Operations.DeleteSymbol<PortfolioRelationshipEntity> = registerSymbol("Operation", "PortfolioRelationshipOperation.Delete");
}

export const PortfolioRelationshipType: EnumType<PortfolioRelationshipType> = new EnumType<PortfolioRelationshipType>("PortfolioRelationshipType");
export type PortfolioRelationshipType =
  "Dependency" |
  "Synergy" |
  "Risk" |
  "Chance";

export namespace PrioritizationMessage {
  export const PleaseProvideTheReasonForDecliningThePrioritization: MessageKey = new MessageKey("PrioritizationMessage", "PleaseProvideTheReasonForDecliningThePrioritization");
}

export const PrioritizationState: EnumType<PrioritizationState> = new EnumType<PrioritizationState>("PrioritizationState");
export type PrioritizationState =
  "Created" |
  "Approved" |
  "Declined";

export namespace ProcesStatusReportObjectivesOperation {
  export const PublishToObjectives : Operations.ExecuteSymbol<StatusReport.StatusReportEntity> = registerSymbol("Operation", "ProcesStatusReportObjectivesOperation.PublishToObjectives");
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
  export const PleaseProvideTheReasonForDecliningTheRequest: MessageKey = new MessageKey("ProjectInitiationMessage", "PleaseProvideTheReasonForDecliningTheRequest");
}

export const ProjectInitiationRequestLiteModel: Type<ProjectInitiationRequestLiteModel> = new Type<ProjectInitiationRequestLiteModel>("ProjectInitiationRequestLiteModel");
export interface ProjectInitiationRequestLiteModel extends Entities.ModelEntity {
  Type: "ProjectInitiationRequestLiteModel";
  state: ProjectInitiationRequestState;
  portfolio: Entities.Lite<Project.PortfolioEntity> | null;
  project: Entities.Lite<Project.ProjectEntity> | null;
  type: InitiationRequestType;
  title: string;
  totalScore: number | null;
}

export const ProjectInitiationRequestState: EnumType<ProjectInitiationRequestState> = new EnumType<ProjectInitiationRequestState>("ProjectInitiationRequestState");
export type ProjectInitiationRequestState =
  "Draft" |
  "Requested" |
  "InEvaluation" |
  "EvaluationFinished" |
  "Suspended" |
  "Approved" |
  "Declined" |
  "Created";

export namespace ProjectInitRequestMessage {
  export const Criteria: MessageKey = new MessageKey("ProjectInitRequestMessage", "Criteria");
  export const Dimension: MessageKey = new MessageKey("ProjectInitRequestMessage", "Dimension");
  export const Relationships: MessageKey = new MessageKey("ProjectInitRequestMessage", "Relationships");
  export const Incoming: MessageKey = new MessageKey("ProjectInitRequestMessage", "Incoming");
  export const Outgoing: MessageKey = new MessageKey("ProjectInitRequestMessage", "Outgoing");
  export const ParentProgramIsNotCreated: MessageKey = new MessageKey("ProjectInitRequestMessage", "ParentProgramIsNotCreated");
  export const ParentOfSelectedProjectIsDifferentFrom0: MessageKey = new MessageKey("ProjectInitRequestMessage", "ParentOfSelectedProjectIsDifferentFrom0");
  export const UserCreateProgram: MessageKey = new MessageKey("ProjectInitRequestMessage", "UserCreateProgram");
  export const UseCreateProject: MessageKey = new MessageKey("ProjectInitRequestMessage", "UseCreateProject");
}

export const ProjectPrioritizationEntity: Type<ProjectPrioritizationEntity> = new Type<ProjectPrioritizationEntity>("ProjectPrioritization");
export interface ProjectPrioritizationEntity extends Entities.Entity {
  Type: "ProjectPrioritization";
  portfolio: Entities.Lite<Project.PortfolioEntity>;
  state: PrioritizationState;
  projects: Entities.MList<Entities.Lite<InitiationRequestEntity>>;
  comment: string | null;
  hasChanges: boolean;
  declineComment: string | null;
}

export namespace ProjectPrioritizationOperation {
  export const PrioritzeProjects : Operations.ConstructSymbol_From<ProjectPrioritizationEntity, Project.PortfolioEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.PrioritzeProjects");
  export const Save : Operations.ExecuteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Save");
  export const Approve : Operations.ExecuteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Approve");
  export const Decline : Operations.ExecuteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Decline");
  export const Delete : Operations.DeleteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Delete");
}

export const ProjectStatusKeyResultsMixin: Type<ProjectStatusKeyResultsMixin> = new Type<ProjectStatusKeyResultsMixin>("ProjectStatusKeyResultsMixin");
export interface ProjectStatusKeyResultsMixin extends Entities.MixinEntity {
  Type: "ProjectStatusKeyResultsMixin";
  keyResults: Entities.MList<KeyResultUpdateEmbedded>;
}

