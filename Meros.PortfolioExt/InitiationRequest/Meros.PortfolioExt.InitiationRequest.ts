//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Portfolio from '../../Meros.Project/Portfolio/Meros.Project.Portfolio'
import * as Program from '../../Meros.Project/Program/Meros.Project.Program'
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

export namespace InitiationMessage {
  export const _0TitlePlaceholder: MessageKey = new MessageKey("InitiationMessage", "_0TitlePlaceholder");
  export const InitiatorPlaceholder: MessageKey = new MessageKey("InitiationMessage", "InitiatorPlaceholder");
  export const OrganizationUnitPlaceholder: MessageKey = new MessageKey("InitiationMessage", "OrganizationUnitPlaceholder");
  export const _0OwnerPlaceholder: MessageKey = new MessageKey("InitiationMessage", "_0OwnerPlaceholder");
  export const DateOfRequestPlaceholder: MessageKey = new MessageKey("InitiationMessage", "DateOfRequestPlaceholder");
  export const SolutionProviderPlaceholder: MessageKey = new MessageKey("InitiationMessage", "SolutionProviderPlaceholder");
  export const ApprovingAuthorityPlaceholder: MessageKey = new MessageKey("InitiationMessage", "ApprovingAuthorityPlaceholder");
  export const EstimatedEffortPlaceholder: MessageKey = new MessageKey("InitiationMessage", "EstimatedEffortPlaceholder");
  export const TargetDeliveryDatePlaceholder: MessageKey = new MessageKey("InitiationMessage", "TargetDeliveryDatePlaceholder");
  export const ContextSituationPlaceholder0: MessageKey = new MessageKey("InitiationMessage", "ContextSituationPlaceholder0");
  export const LegalBasisPlaceholder0: MessageKey = new MessageKey("InitiationMessage", "LegalBasisPlaceholder0");
  export const OutcomesPlaceholder: MessageKey = new MessageKey("InitiationMessage", "OutcomesPlaceholder");
  export const ImpactPlaceholder: MessageKey = new MessageKey("InitiationMessage", "ImpactPlaceholder");
  export const SuccessCriteriaPlaceholder: MessageKey = new MessageKey("InitiationMessage", "SuccessCriteriaPlaceholder");
  export const AssumptionsPlaceholder: MessageKey = new MessageKey("InitiationMessage", "AssumptionsPlaceholder");
  export const ConstraintsPlaceholder: MessageKey = new MessageKey("InitiationMessage", "ConstraintsPlaceholder");
  export const RisksPlaceholder: MessageKey = new MessageKey("InitiationMessage", "RisksPlaceholder");
  export const HighLevel: MessageKey = new MessageKey("InitiationMessage", "HighLevel");
  export const BusinessNeedProblemOpportunity: MessageKey = new MessageKey("InitiationMessage", "BusinessNeedProblemOpportunity");
  export const PleaseProvideTheReasonForDecliningTheRequest: MessageKey = new MessageKey("InitiationMessage", "PleaseProvideTheReasonForDecliningTheRequest");
  export const Basic: MessageKey = new MessageKey("InitiationMessage", "Basic");
  export const EnterTheBasic0InformationAccordingToThePMFlexMethodology: MessageKey = new MessageKey("InitiationMessage", "EnterTheBasic0InformationAccordingToThePMFlexMethodology");
  export const Context: MessageKey = new MessageKey("InitiationMessage", "Context");
  export const DescribeThe0SpecificContextAndFrameworkConditions: MessageKey = new MessageKey("InitiationMessage", "DescribeThe0SpecificContextAndFrameworkConditions");
  export const ResscourceAndBudget: MessageKey = new MessageKey("InitiationMessage", "ResscourceAndBudget");
  export const DefineTheFinancialAndHumanResourcesForThe0: MessageKey = new MessageKey("InitiationMessage", "DefineTheFinancialAndHumanResourcesForThe0");
  export const CustomProperties: MessageKey = new MessageKey("InitiationMessage", "CustomProperties");
  export const CompleteTheCustomPropertiesRequiredByTheParentProgramOrProtfolio: MessageKey = new MessageKey("InitiationMessage", "CompleteTheCustomPropertiesRequiredByTheParentProgramOrProtfolio");
  export const Connections: MessageKey = new MessageKey("InitiationMessage", "Connections");
  export const DefineTheDependenciesAndConnectionsToOther0sOrSystems: MessageKey = new MessageKey("InitiationMessage", "DefineTheDependenciesAndConnectionsToOther0sOrSystems");
  export const Overview: MessageKey = new MessageKey("InitiationMessage", "Overview");
  export const ReviewAllEntriesAndCompleteThePMFlex0Documentation: MessageKey = new MessageKey("InitiationMessage", "ReviewAllEntriesAndCompleteThePMFlex0Documentation");
  export const _0Basics: MessageKey = new MessageKey("InitiationMessage", "_0Basics");
  export const DefineTheBasicPropertiesOfThe0: MessageKey = new MessageKey("InitiationMessage", "DefineTheBasicPropertiesOfThe0");
  export const Responibilities: MessageKey = new MessageKey("InitiationMessage", "Responibilities");
  export const PMFlexRolesAndResponsibilities: MessageKey = new MessageKey("InitiationMessage", "PMFlexRolesAndResponsibilities");
  export const Back: MessageKey = new MessageKey("InitiationMessage", "Back");
  export const Next: MessageKey = new MessageKey("InitiationMessage", "Next");
  export const ProjectOverview: MessageKey = new MessageKey("InitiationMessage", "ProjectOverview");
  export const DeliveryDate: MessageKey = new MessageKey("InitiationMessage", "DeliveryDate");
  export const Effort: MessageKey = new MessageKey("InitiationMessage", "Effort");
  export const Manager: MessageKey = new MessageKey("InitiationMessage", "Manager");
  export const Portfolio: MessageKey = new MessageKey("InitiationMessage", "Portfolio");
  export const Type: MessageKey = new MessageKey("InitiationMessage", "Type");
  export const Title: MessageKey = new MessageKey("InitiationMessage", "Title");
  export const Parent0: MessageKey = new MessageKey("InitiationMessage", "Parent0");
  export const From0: MessageKey = new MessageKey("InitiationMessage", "From0");
  export const TheParent01DefinesNoCustomProperties_G: MessageKey = new MessageKey("InitiationMessage", "TheParent01DefinesNoCustomProperties_G");
  export const NoParentDomainSelected: MessageKey = new MessageKey("InitiationMessage", "NoParentDomainSelected");
  export const NoCustomProperties: MessageKey = new MessageKey("InitiationMessage", "NoCustomProperties");
  export const PleaseSelectTheParentDomainToRevealTheCustomProperties: MessageKey = new MessageKey("InitiationMessage", "PleaseSelectTheParentDomainToRevealTheCustomProperties");
  export const IsThereAnyInformationYouWouldLikeToShareWithTheRequester: MessageKey = new MessageKey("InitiationMessage", "IsThereAnyInformationYouWouldLikeToShareWithTheRequester");
  export const _0TitleLabel: MessageKey = new MessageKey("InitiationMessage", "_0TitleLabel");
  export const _0Composition: MessageKey = new MessageKey("InitiationMessage", "_0Composition");
  export const DetachFrom0: MessageKey = new MessageKey("InitiationMessage", "DetachFrom0");
  export const ApprovedInitiationRequest: MessageKey = new MessageKey("InitiationMessage", "ApprovedInitiationRequest");
  export const YouAreAboutToRemove01FromThis2DoYouWantToContinue: MessageKey = new MessageKey("InitiationMessage", "YouAreAboutToRemove01FromThis2DoYouWantToContinue");
}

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
  approvedOn: string /*DateTime*/ | null;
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
  export const CreateInitiationRequestFromProgram : Operations.ConstructSymbol_From<InitiationRequestEntity, Program.ProgramEntity> = registerSymbol("Operation", "InitiationRequestOperation.CreateInitiationRequestFromProgram");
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

export const InitRequestLiteModel: Type<InitRequestLiteModel> = new Type<InitRequestLiteModel>("InitRequestLiteModel");
export interface InitRequestLiteModel extends Entities.ModelEntity {
  Type: "InitRequestLiteModel";
  title: string;
  approvedOn: string /*DateTime*/ | null;
}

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

export const ProjectPrioritizationEntity: Type<ProjectPrioritizationEntity> = new Type<ProjectPrioritizationEntity>("ProjectPrioritization");
export interface ProjectPrioritizationEntity extends Entities.Entity {
  Type: "ProjectPrioritization";
  portfolio: Entities.Lite<Portfolio.PortfolioEntity>;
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

