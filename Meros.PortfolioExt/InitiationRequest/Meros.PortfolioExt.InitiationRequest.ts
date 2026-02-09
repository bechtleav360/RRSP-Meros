//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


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
  messageForRequester: string | null;
  messageForRequesterFrom: Entities.Lite<Authorization.UserEntity> | null;
  customProperties: Entities.MList<InitiationRequestCustomPropertyEmbedded>;
  declineReason: string | null;
  sensitivity: DocumentSensitivity | null;
  version: string;
  evaluationCriteriaValues: Entities.MList<PortfolioEvaluationCriteriaValueEmbedded>;
  evaluationDimensionScores: Entities.MList<PortfolioDimensionScoreEmbedded>;
  totalScore: number | null;
  averageDailyRate: number;
}

export const InitiationRequestGlobalConfigurationEntity: Type<InitiationRequestGlobalConfigurationEntity> = new Type<InitiationRequestGlobalConfigurationEntity>("InitiationRequestGlobalConfiguration");
export interface InitiationRequestGlobalConfigurationEntity extends Entities.Entity {
  Type: "InitiationRequestGlobalConfiguration";
  unique: boolean;
  evaluationDimensions: Entities.MList<PortfolioEvaluationDimensionEntity>;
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
  export const SpecifyThePortfolioOrProgrammInWhichYourProjectShouldBeIncluded: MessageKey = new MessageKey("InitiationRequestMessage", "SpecifyThePortfolioOrProgrammInWhichYourProjectShouldBeIncluded");
}

export namespace InitiationRequestOperation {
  export const CreateInitiationRequestFromProject : Operations.ConstructSymbol_From<InitiationRequestEntity, Project.ProjectEntity> = registerSymbol("Operation", "InitiationRequestOperation.CreateInitiationRequestFromProject");
  export const CreateInitiationRequestFromProgram : Operations.ConstructSymbol_From<InitiationRequestEntity, Project.ProgramEntity> = registerSymbol("Operation", "InitiationRequestOperation.CreateInitiationRequestFromProgram");
  export const Save : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Save");
  export const Request : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Request");
  export const BackToRequester : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.BackToRequester");
  export const Rollback : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.Rollback");
  export const StartEvaluation : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.StartEvaluation");
  export const FinishEvaluation : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.FinishEvaluation");
  export const ReopenEvaluation : Operations.ExecuteSymbol<InitiationRequestEntity> = registerSymbol("Operation", "InitiationRequestOperation.ReopenEvaluation");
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

export const PortfolioDimensionScoreEmbedded: Type<PortfolioDimensionScoreEmbedded> = new Type<PortfolioDimensionScoreEmbedded>("PortfolioDimensionScoreEmbedded");
export interface PortfolioDimensionScoreEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioDimensionScoreEmbedded";
  dimension: Entities.Lite<PortfolioEvaluationDimensionEntity>;
  score: number | null;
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
  globalConfiguration: Entities.Lite<InitiationRequestGlobalConfigurationEntity> | null;
  name: string;
  description: string | null;
  weight: number;
  order: number;
  evaluationCriterias: Entities.MList<PortfolioEvaluationCriteriaEntity>;
}

export namespace PortfolioGlobalConfigurationOperation {
  export const Save : Operations.ExecuteSymbol<InitiationRequestGlobalConfigurationEntity> = registerSymbol("Operation", "PortfolioGlobalConfigurationOperation.Save");
}

export namespace PrioritizationMessage {
  export const PleaseProvideTheReasonForDecliningThePrioritization: MessageKey = new MessageKey("PrioritizationMessage", "PleaseProvideTheReasonForDecliningThePrioritization");
}

export const PrioritizationState: EnumType<PrioritizationState> = new EnumType<PrioritizationState>("PrioritizationState");
export type PrioritizationState =
  "Created" |
  "Approved" |
  "Declined";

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
  export const IsThereAnyInformationYouWouldLikeToShareWithTheRequester: MessageKey = new MessageKey("ProjectInitiationMessage", "IsThereAnyInformationYouWouldLikeToShareWithTheRequester");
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
  export const Save : Operations.ExecuteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Save");
  export const Approve : Operations.ExecuteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Approve");
  export const Decline : Operations.ExecuteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Decline");
  export const Delete : Operations.DeleteSymbol<ProjectPrioritizationEntity> = registerSymbol("Operation", "ProjectPrioritizationOperation.Delete");
}

