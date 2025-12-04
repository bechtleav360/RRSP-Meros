//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Protocol from '../Meros.Protocol/Meros.Protocol'
import * as Risk from '../Meros.Risk/Meros.Risk'


export const CapacityRoleEntity: Type<CapacityRoleEntity> = new Type<CapacityRoleEntity>("CapacityRole");
export interface CapacityRoleEntity extends Entities.Entity {
  Type: "CapacityRole";
  name: string;
}

export namespace CapacityRoleOperation {
  export const Save : Operations.ExecuteSymbol<CapacityRoleEntity> = registerSymbol("Operation", "CapacityRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<CapacityRoleEntity> = registerSymbol("Operation", "CapacityRoleOperation.Delete");
}

export const DocumentSensitivity: EnumType<DocumentSensitivity> = new EnumType<DocumentSensitivity>("DocumentSensitivity");
export type DocumentSensitivity =
  "Public" |
  "Basic" |
  "High";

export const DomainResponsibilityEntity: Type<DomainResponsibilityEntity> = new Type<DomainResponsibilityEntity>("DomainResponsibility");
export interface DomainResponsibilityEntity extends Entities.Entity {
  Type: "DomainResponsibility";
  domainLevel: Project.DomainLevel;
  level: DomainResponsibilityLevel;
  shortName: string;
  name: string;
  description: string;
  dutyDescription: string;
  iconName: string;
  onlyOneMember: boolean;
}

export const DomainResponsibilityGroupEntity: Type<DomainResponsibilityGroupEntity> = new Type<DomainResponsibilityGroupEntity>("DomainResponsibilityGroup");
export interface DomainResponsibilityGroupEntity extends Entities.Entity {
  Type: "DomainResponsibilityGroup";
  domain: Entities.Lite<Project.IDomainEntity>;
  name: string;
}

export namespace DomainResponsibilityGroupOperation {
  export const Save : Operations.ExecuteSymbol<DomainResponsibilityGroupEntity> = registerSymbol("Operation", "DomainResponsibilityGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainResponsibilityGroupEntity> = registerSymbol("Operation", "DomainResponsibilityGroupOperation.Delete");
}

export const DomainResponsibilityLevel: EnumType<DomainResponsibilityLevel> = new EnumType<DomainResponsibilityLevel>("DomainResponsibilityLevel");
export type DomainResponsibilityLevel =
  "ManagementLevel" |
  "SteeringLevel" |
  "ControlLevel" |
  "AdministrativeLevel" |
  "ExecutionLevel";

export namespace DomainResponsibilityMessage {
  export const PMFlex0OrganizationalChart: MessageKey = new MessageKey("DomainResponsibilityMessage", "PMFlex0OrganizationalChart");
  export const Level: MessageKey = new MessageKey("DomainResponsibilityMessage", "Level");
  export const Optional: MessageKey = new MessageKey("DomainResponsibilityMessage", "Optional");
  export const LevelShouldNotBeManagementLevel: MessageKey = new MessageKey("DomainResponsibilityMessage", "LevelShouldNotBeManagementLevel");
  export const AGB: MessageKey = new MessageKey("DomainResponsibilityMessage", "AGB");
  export const AppropriateDecisionMakingBody: MessageKey = new MessageKey("DomainResponsibilityMessage", "AppropriateDecisionMakingBody");
  export const StrategicDecisionsAndInvestments: MessageKey = new MessageKey("DomainResponsibilityMessage", "StrategicDecisionsAndInvestments");
  export const MakesStrategicDecisions: MessageKey = new MessageKey("DomainResponsibilityMessage", "MakesStrategicDecisions");
  export const AdditionallyReportToTheFollowing0: MessageKey = new MessageKey("DomainResponsibilityMessage", "AdditionallyReportToTheFollowing0");
  export const _0ManagementLevelOptional: MessageKey = new MessageKey("DomainResponsibilityMessage", "_0ManagementLevelOptional");
  export const OnlyActivateIfProjectStatusReportsAreToBePublished: MessageKey = new MessageKey("DomainResponsibilityMessage", "OnlyActivateIfProjectStatusReportsAreToBePublished");
  export const ConsolidatesProjectReportsFor0: MessageKey = new MessageKey("DomainResponsibilityMessage", "ConsolidatesProjectReportsFor0");
  export const GroupSelection: MessageKey = new MessageKey("DomainResponsibilityMessage", "GroupSelection");
  export const SelectTheGroupThatThisMemberBelongsTo: MessageKey = new MessageKey("DomainResponsibilityMessage", "SelectTheGroupThatThisMemberBelongsTo");
  export const RemoveMemberFromRole: MessageKey = new MessageKey("DomainResponsibilityMessage", "RemoveMemberFromRole");
  export const RemoveParent: MessageKey = new MessageKey("DomainResponsibilityMessage", "RemoveParent");
  export const Add0ForReportingTo: MessageKey = new MessageKey("DomainResponsibilityMessage", "Add0ForReportingTo");
  export const ParentIsNotSet: MessageKey = new MessageKey("DomainResponsibilityMessage", "ParentIsNotSet");
}

export namespace DomainResponsibilityOperation {
  export const Save : Operations.ExecuteSymbol<DomainResponsibilityEntity> = registerSymbol("Operation", "DomainResponsibilityOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainResponsibilityEntity> = registerSymbol("Operation", "DomainResponsibilityOperation.Delete");
}

export const DomainRolePortfolioExtMixin: Type<DomainRolePortfolioExtMixin> = new Type<DomainRolePortfolioExtMixin>("DomainRolePortfolioExtMixin");
export interface DomainRolePortfolioExtMixin extends Entities.MixinEntity {
  Type: "DomainRolePortfolioExtMixin";
  composition: Project.AccessLevel;
  definition: Project.AccessLevel;
  realisation: Project.AccessLevel;
}

export const EvaluationValue: EnumType<EvaluationValue> = new EnumType<EvaluationValue>("EvaluationValue");
export type EvaluationValue =
  "Low" |
  "MediumLow" |
  "Medium" |
  "MediumHigh" |
  "High";

export const InitiationRequestCustomPropertyEmbedded: Type<InitiationRequestCustomPropertyEmbedded> = new Type<InitiationRequestCustomPropertyEmbedded>("InitiationRequestCustomPropertyEmbedded");
export interface InitiationRequestCustomPropertyEmbedded extends Entities.EmbeddedEntity {
  Type: "InitiationRequestCustomPropertyEmbedded";
  property: InitiationRequestPropertyEntity;
  value: string;
}

export const InitiationRequestEntity: Type<InitiationRequestEntity> = new Type<InitiationRequestEntity>("InitiationRequest");
export interface InitiationRequestEntity extends Entities.Entity {
  Type: "InitiationRequest";
  creationDate: string /*DateTime*/;
  state: InitiationRequestState;
  priority: number | null;
  parentDomain: Entities.Lite<Project.IDomainEntity> | null;
  fromDomain: Entities.Lite<Project.IDomainEntity>;
  isLast: boolean;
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
  messageForManager: string | null;
  messageForManagerFrom: Entities.Lite<Authorization.UserEntity> | null;
  customProperties: Entities.MList<InitiationRequestCustomPropertyEmbedded>;
  declineReason: string | null;
  sensitivity: DocumentSensitivity | null;
  version: string;
  evaluationCriteriaValues: Entities.MList<PortfolioEvaluationCriteriaValueEmbedded>;
  evaluationDimensionScores: Entities.MList<PortfolioDimensionScoreEmbedded>;
  totalScore: number | null;
  averageDailyRate: number;
}

export namespace InitiationRequestMessage {
  export const Criteria: MessageKey = new MessageKey("InitiationRequestMessage", "Criteria");
  export const Dimension: MessageKey = new MessageKey("InitiationRequestMessage", "Dimension");
  export const Incoming: MessageKey = new MessageKey("InitiationRequestMessage", "Incoming");
  export const Outgoing: MessageKey = new MessageKey("InitiationRequestMessage", "Outgoing");
  export const ExtraProperty0: MessageKey = new MessageKey("InitiationRequestMessage", "ExtraProperty0");
  export const MissingMandatoryProperty0: MessageKey = new MessageKey("InitiationRequestMessage", "MissingMandatoryProperty0");
  export const InvalidValue0InProperty1: MessageKey = new MessageKey("InitiationRequestMessage", "InvalidValue0InProperty1");
  export const _0AlreadyHasActiveInitiationRequest: MessageKey = new MessageKey("InitiationRequestMessage", "_0AlreadyHasActiveInitiationRequest");
}

export namespace InitiationRequestOperation {
  export const CreateInitiationRequestFromProject : Operations.ConstructSymbol_From<InitiationRequestEntity, Project.ProjectEntity> = registerSymbol("Operation", "InitiationRequestOperation.CreateInitiationRequestFromProject");
  export const CreateInitiationRequestFromProgram : Operations.ConstructSymbol_From<InitiationRequestEntity, Project.ProgramEntity> = registerSymbol("Operation", "InitiationRequestOperation.CreateInitiationRequestFromProgram");
  export const Save : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Save");
  export const Request : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Request");
  export const BackToManager : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.BackToManager");
  export const Rollback : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Rollback");
  export const StartEvaluation : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.StartEvaluation");
  export const FinishEvaluation : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.FinishEvaluation");
  export const Approve : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Approve");
  export const Decline : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Decline");
  export const Suspend : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Suspend");
  export const Retry : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Retry");
  export const Delete : Operations.DeleteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Delete");
}

export const InitiationRequestPropertyEntity: Type<InitiationRequestPropertyEntity> = new Type<InitiationRequestPropertyEntity>("InitiationRequestProperty");
export interface InitiationRequestPropertyEntity extends Entities.Entity {
  Type: "InitiationRequestProperty";
  parent: Entities.Lite<Project.IDomainEntity>;
  shortName: string;
  displayName: string;
  helpText: string | null;
  placeholder: string | null;
  isMandatory: boolean;
  order: number;
  type: InitiationRequestPropertyType;
  options: Entities.MList<InitRequestPropertyOptionEmbedded>;
}

export namespace InitiationRequestPropertyOperation {
  export const Save : Operations.ExecuteSymbol<InitiationRequestPropertyEntity> = registerSymbol("Operation", "InitiationRequestPropertyOperation.Save");
  export const Delete : Operations.DeleteSymbol<InitiationRequestPropertyEntity> = registerSymbol("Operation", "InitiationRequestPropertyOperation.Delete");
}

export const InitiationRequestPropertyType: EnumType<InitiationRequestPropertyType> = new EnumType<InitiationRequestPropertyType>("InitiationRequestPropertyType");
export type InitiationRequestPropertyType =
  "Text" |
  "Select" |
  "MultiSelect";

export namespace InitiationRequestQuery {
  export const InitRequestParents: QueryKey = new QueryKey("InitiationRequestQuery", "InitRequestParents");
}

export const InitiationRequestState: EnumType<InitiationRequestState> = new EnumType<InitiationRequestState>("InitiationRequestState");
export type InitiationRequestState =
  "Draft" |
  "Requested" |
  "InEvaluation" |
  "EvaluationFinished" |
  "Suspended" |
  "Approved" |
  "Declined";

export const InitRequestPropertyOptionEmbedded: Type<InitRequestPropertyOptionEmbedded> = new Type<InitRequestPropertyOptionEmbedded>("InitRequestPropertyOptionEmbedded");
export interface InitRequestPropertyOptionEmbedded extends Entities.EmbeddedEntity {
  Type: "InitRequestPropertyOptionEmbedded";
  key: string;
  displayName: string;
}

export const MemberResponsibilityEntity: Type<MemberResponsibilityEntity> = new Type<MemberResponsibilityEntity>("MemberResponsibility");
export interface MemberResponsibilityEntity extends Entities.Entity {
  Type: "MemberResponsibility";
  member: Entities.Lite<Project.MemberEntity>;
  responsibility: Entities.Lite<DomainResponsibilityEntity>;
  responsibilityGroup: Entities.Lite<DomainResponsibilityGroupEntity> | null;
}

export namespace MemberResponsibilityOperation {
  export const Save : Operations.ExecuteSymbol<MemberResponsibilityEntity> = registerSymbol("Operation", "MemberResponsibilityOperation.Save");
  export const Delete : Operations.DeleteSymbol<MemberResponsibilityEntity> = registerSymbol("Operation", "MemberResponsibilityOperation.Delete");
}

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

export const PlannedCapacityEntity: Type<PlannedCapacityEntity> = new Type<PlannedCapacityEntity>("PlannedCapacity");
export interface PlannedCapacityEntity extends Entities.Entity {
  Type: "PlannedCapacity";
  role: Entities.Lite<CapacityRoleEntity>;
  domain: Entities.Lite<Project.IDomainEntity> | null;
  parent: Entities.Lite<PlannedCapacityEntity> | null;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  capacityAmount: number;
}

export const PlannedCapacityLiteModel: Type<PlannedCapacityLiteModel> = new Type<PlannedCapacityLiteModel>("PlannedCapacityLiteModel");
export interface PlannedCapacityLiteModel extends Entities.ModelEntity {
  Type: "PlannedCapacityLiteModel";
  role: Entities.Lite<CapacityRoleEntity>;
  source: Entities.Lite<Project.IDomainEntity> | null;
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
  source: Entities.Lite<Project.IDomainEntity>;
  target: Entities.Lite<Project.IDomainEntity>;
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

export const ProgramBusinessCaseEntity: Type<ProgramBusinessCaseEntity> = new Type<ProgramBusinessCaseEntity>("ProgramBusinessCase");
export interface ProgramBusinessCaseEntity extends Entities.Entity {
  Type: "ProgramBusinessCase";
  program: Entities.Lite<Project.ProgramEntity>;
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

export const ProgramCharterEntity: Type<ProgramCharterEntity> = new Type<ProgramCharterEntity>("ProgramCharter");
export interface ProgramCharterEntity extends Entities.Entity {
  Type: "ProgramCharter";
  program: Entities.Lite<Project.ProgramEntity>;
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
  export const Basic: MessageKey = new MessageKey("ProjectInitiationMessage", "Basic");
  export const EnterTheBasicProjectInformationAccordingToThePMFlexMethodology: MessageKey = new MessageKey("ProjectInitiationMessage", "EnterTheBasicProjectInformationAccordingToThePMFlexMethodology");
  export const Context: MessageKey = new MessageKey("ProjectInitiationMessage", "Context");
  export const DescribeTheProjectSpecificContextAndFrameworkConditions: MessageKey = new MessageKey("ProjectInitiationMessage", "DescribeTheProjectSpecificContextAndFrameworkConditions");
  export const ResscourceAndBudget: MessageKey = new MessageKey("ProjectInitiationMessage", "ResscourceAndBudget");
  export const DefineTheFinancialAndHumanResourcesForTheProject: MessageKey = new MessageKey("ProjectInitiationMessage", "DefineTheFinancialAndHumanResourcesForTheProject");
  export const CustomProperties: MessageKey = new MessageKey("ProjectInitiationMessage", "CustomProperties");
  export const CompleteTheCustomPropertiesRequiredByTheParentProgramOrProtfolio: MessageKey = new MessageKey("ProjectInitiationMessage", "CompleteTheCustomPropertiesRequiredByTheParentProgramOrProtfolio");
  export const Connections: MessageKey = new MessageKey("ProjectInitiationMessage", "Connections");
  export const DefineTheDependenciesAndConnectionsToOtherProjectsOrSystems: MessageKey = new MessageKey("ProjectInitiationMessage", "DefineTheDependenciesAndConnectionsToOtherProjectsOrSystems");
  export const Overview: MessageKey = new MessageKey("ProjectInitiationMessage", "Overview");
  export const ReviewAllEntriesAndCompleteThePMFlexProjectDocumentation: MessageKey = new MessageKey("ProjectInitiationMessage", "ReviewAllEntriesAndCompleteThePMFlexProjectDocumentation");
  export const ProjectBasics: MessageKey = new MessageKey("ProjectInitiationMessage", "ProjectBasics");
  export const DefineTheBasicPropertiesOfTheProject: MessageKey = new MessageKey("ProjectInitiationMessage", "DefineTheBasicPropertiesOfTheProject");
  export const Responibilities: MessageKey = new MessageKey("ProjectInitiationMessage", "Responibilities");
  export const PMFlexRolesAndResponsibilities: MessageKey = new MessageKey("ProjectInitiationMessage", "PMFlexRolesAndResponsibilities");
  export const Back: MessageKey = new MessageKey("ProjectInitiationMessage", "Back");
  export const Next: MessageKey = new MessageKey("ProjectInitiationMessage", "Next");
  export const ProjectOverview: MessageKey = new MessageKey("ProjectInitiationMessage", "ProjectOverview");
  export const DeliveryDate: MessageKey = new MessageKey("ProjectInitiationMessage", "DeliveryDate");
  export const Effort: MessageKey = new MessageKey("ProjectInitiationMessage", "Effort");
  export const Manager: MessageKey = new MessageKey("ProjectInitiationMessage", "Manager");
  export const Portfolio: MessageKey = new MessageKey("ProjectInitiationMessage", "Portfolio");
  export const Type: MessageKey = new MessageKey("ProjectInitiationMessage", "Type");
  export const Title: MessageKey = new MessageKey("ProjectInitiationMessage", "Title");
  export const Parent0: MessageKey = new MessageKey("ProjectInitiationMessage", "Parent0");
  export const From0: MessageKey = new MessageKey("ProjectInitiationMessage", "From0");
  export const TheParent01DefinesNoCustomProperties_G: MessageKey = new MessageKey("ProjectInitiationMessage", "TheParent01DefinesNoCustomProperties_G");
  export const NoParentDomainSelected: MessageKey = new MessageKey("ProjectInitiationMessage", "NoParentDomainSelected");
  export const NoCustomProperties: MessageKey = new MessageKey("ProjectInitiationMessage", "NoCustomProperties");
  export const PleaseSelectTheParentDomainToRevealTheCustomProperties: MessageKey = new MessageKey("ProjectInitiationMessage", "PleaseSelectTheParentDomainToRevealTheCustomProperties");
  export const IsThereAnyInformationYouWouldLikeToShareWithTheManager: MessageKey = new MessageKey("ProjectInitiationMessage", "IsThereAnyInformationYouWouldLikeToShareWithTheManager");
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

export namespace ReportingParentQuery {
  export const Programs: QueryKey = new QueryKey("ReportingParentQuery", "Programs");
  export const Portfolios: QueryKey = new QueryKey("ReportingParentQuery", "Portfolios");
}

export namespace StatusReportExtraOperation {
  export const AddMilestoneToProjectStatusReport : Operations.ExecuteSymbol<Protocol.MilestoneEntity> = registerSymbol("Operation", "StatusReportExtraOperation.AddMilestoneToProjectStatusReport");
  export const AddRiskToProjectStatusReport : Operations.ExecuteSymbol<Risk.RiskEntity> = registerSymbol("Operation", "StatusReportExtraOperation.AddRiskToProjectStatusReport");
}

