//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Word from '../../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as WorkPackage from '../WorkPackage/Meros.PlanningProject.WorkPackage'
import * as Base from '../Base/Meros.PlanningProject.Base'
import * as Risk from '../../Meros.Risk/Meros.Risk'

export interface IProjectScope {
  saving?: Promise<void> | "saved" | "error";
}

export interface GoalEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface RequirementEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface AssumptionEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ConstraintEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface DeliverableEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ServiceEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ChangeRequestEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ServiceTemplateEntity {
  saving?: Promise<void> | "saved" | "error";
}

export const AssumptionEntity: Type<AssumptionEntity> = new Type<AssumptionEntity>("Assumption");
export interface AssumptionEntity extends Entities.Entity, IProjectScope {
  Type: "Assumption";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<AssumptionEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  validatedBy: Entities.Lite<Project.IDomainMember> | null;
  deadline: string /*DateOnly*/ | null;
  validationStatus: AssumptionStatus | null;
  otherInformation: string | null;
  isRisk: boolean;
}

export namespace AssumptionMessage {
  export const RiskFromAssumption0: MessageKey = new MessageKey("AssumptionMessage", "RiskFromAssumption0");
}

export namespace AssumptionOperation {
  export const CreateRiskFromAssumption : Operations.ConstructSymbol_From<Risk.RiskEntity, AssumptionEntity> = registerSymbol("Operation", "AssumptionOperation.CreateRiskFromAssumption");
  export const Save : Operations.ExecuteSymbol<AssumptionEntity> = registerSymbol("Operation", "AssumptionOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<AssumptionEntity> = registerSymbol("Operation", "AssumptionOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<AssumptionEntity> = registerSymbol("Operation", "AssumptionOperation.Move");
  export const Delete : Operations.DeleteSymbol<AssumptionEntity> = registerSymbol("Operation", "AssumptionOperation.Delete");
}

export const AssumptionStatus: EnumType<AssumptionStatus> = new EnumType<AssumptionStatus>("AssumptionStatus");
export type AssumptionStatus =
  "Open" |
  "InProgress" |
  "Done" |
  "OnHold";

export const ChangeRequestCommentEntity: Type<ChangeRequestCommentEntity> = new Type<ChangeRequestCommentEntity>("ChangeRequestComment");
export interface ChangeRequestCommentEntity extends Entities.Entity {
  Type: "ChangeRequestComment";
  changeRequest: Entities.Lite<ChangeRequestEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateTime*/;
  comment: string;
}

export namespace ChangeRequestCommentOperation {
  export const Save : Operations.ExecuteSymbol<ChangeRequestCommentEntity> = registerSymbol("Operation", "ChangeRequestCommentOperation.Save");
  export const Delete : Operations.DeleteSymbol<ChangeRequestCommentEntity> = registerSymbol("Operation", "ChangeRequestCommentOperation.Delete");
}

export const ChangeRequestEntity: Type<ChangeRequestEntity> = new Type<ChangeRequestEntity>("ChangeRequest");
export interface ChangeRequestEntity extends Entities.Entity, IProjectScope {
  Type: "ChangeRequest";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ChangeRequestEntity> | null;
  routeId: string | null;
  requestDate: string /*DateOnly*/;
  priority: ChangeRequestPriority;
  title: string;
  summary: string | null;
  attachments: Entities.MList<Files.FilePathEmbedded>;
  status: ChangeRequestStatus;
  costEstimate: EstimationSizeEntity | null;
  exactCost: number | null;
  affectedComponentsOrSystems: string | null;
  affectedThirdPartySystems: string | null;
  plannedReleaseDate: string /*DateOnly*/ | null;
  implementationRisks: string | null;
  nonImplementationRisks: string | null;
  generatedFile: Files.FilePathEmbedded | null;
}

export namespace ChangeRequestFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "ChangeRequestFileType.ReportFile");
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "ChangeRequestFileType.Attachment");
}

export namespace ChangeRequestMessage {
  export const ChangeRequestTemplateNotFound: MessageKey = new MessageKey("ChangeRequestMessage", "ChangeRequestTemplateNotFound");
  export const Generate: MessageKey = new MessageKey("ChangeRequestMessage", "Generate");
  export const Comments: MessageKey = new MessageKey("ChangeRequestMessage", "Comments");
}

export namespace ChangeRequestOperation {
  export const Create : Operations.ConstructSymbol_Simple<ChangeRequestEntity> = registerSymbol("Operation", "ChangeRequestOperation.Create");
  export const Save : Operations.ExecuteSymbol<ChangeRequestEntity> = registerSymbol("Operation", "ChangeRequestOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ChangeRequestEntity> = registerSymbol("Operation", "ChangeRequestOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ChangeRequestEntity> = registerSymbol("Operation", "ChangeRequestOperation.Move");
  export const Generate : Operations.ExecuteSymbol<ChangeRequestEntity> = registerSymbol("Operation", "ChangeRequestOperation.Generate");
  export const Delete : Operations.DeleteSymbol<ChangeRequestEntity> = registerSymbol("Operation", "ChangeRequestOperation.Delete");
}

export const ChangeRequestPriority: EnumType<ChangeRequestPriority> = new EnumType<ChangeRequestPriority>("ChangeRequestPriority");
export type ChangeRequestPriority =
  "Low" |
  "Medium" |
  "High";

export const ChangeRequestStatus: EnumType<ChangeRequestStatus> = new EnumType<ChangeRequestStatus>("ChangeRequestStatus");
export type ChangeRequestStatus =
  "Draft" |
  "HandedOverToCustomer" |
  "Accepted" |
  "Declined";

export const ChangeRequestTemplateEntity: Type<ChangeRequestTemplateEntity> = new Type<ChangeRequestTemplateEntity>("ChangeRequestTemplate");
export interface ChangeRequestTemplateEntity extends Entities.Entity {
  Type: "ChangeRequestTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ChangeRequestTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ChangeRequestTemplateEntity> = registerSymbol("Operation", "ChangeRequestTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ChangeRequestTemplateEntity> = registerSymbol("Operation", "ChangeRequestTemplateOperation.Delete");
}

export const ConstraintEntity: Type<ConstraintEntity> = new Type<ConstraintEntity>("Constraint");
export interface ConstraintEntity extends Entities.Entity, IProjectScope {
  Type: "Constraint";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ConstraintEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  owner: Entities.Lite<Project.IDomainMember> | null;
  otherInformation: string | null;
  isEvent: boolean;
  eventDate: string /*DateOnly*/ | null;
  event: Entities.Lite<WorkPackage.EventEntity> | null;
}

export namespace ConstraintOperation {
  export const Save : Operations.ExecuteSymbol<ConstraintEntity> = registerSymbol("Operation", "ConstraintOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ConstraintEntity> = registerSymbol("Operation", "ConstraintOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ConstraintEntity> = registerSymbol("Operation", "ConstraintOperation.Move");
  export const Delete : Operations.DeleteSymbol<ConstraintEntity> = registerSymbol("Operation", "ConstraintOperation.Delete");
}

export const DeliverableEntity: Type<DeliverableEntity> = new Type<DeliverableEntity>("Deliverable");
export interface DeliverableEntity extends Entities.Entity, IProjectScope {
  Type: "Deliverable";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<DeliverableEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  owner: Entities.Lite<Project.IDomainMember> | null;
  otherInformation: string | null;
}

export namespace DeliverableOperation {
  export const Save : Operations.ExecuteSymbol<DeliverableEntity> = registerSymbol("Operation", "DeliverableOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<DeliverableEntity> = registerSymbol("Operation", "DeliverableOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<DeliverableEntity> = registerSymbol("Operation", "DeliverableOperation.Move");
  export const Delete : Operations.DeleteSymbol<DeliverableEntity> = registerSymbol("Operation", "DeliverableOperation.Delete");
}

export const DomainRolePlanningMixin: Type<DomainRolePlanningMixin> = new Type<DomainRolePlanningMixin>("DomainRolePlanningMixin");
export interface DomainRolePlanningMixin extends Entities.MixinEntity {
  Type: "DomainRolePlanningMixin";
  planning: Project.AccessLevel;
}

export const EstimationSizeEntity: Type<EstimationSizeEntity> = new Type<EstimationSizeEntity>("EstimationSize");
export interface EstimationSizeEntity extends Entities.Entity {
  Type: "EstimationSize";
  name: string;
  min: number;
  max: number;
}

export const GoalEntity: Type<GoalEntity> = new Type<GoalEntity>("Goal");
export interface GoalEntity extends Entities.Entity, IProjectScope {
  Type: "Goal";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<GoalEntity> | null;
  routeId: string | null;
  title: string;
  progress: number;
  appliesTo: Entities.Lite<GoalEntity> | null;
  description: string | null;
  keyResults: string | null;
  deadline: string /*DateOnly*/ | null;
  acceptedBy: Entities.Lite<Project.IDomainMember> | null;
  otherInformation: string | null;
}

export namespace GoalMessage {
  export const UpdatingByGoals: MessageKey = new MessageKey("GoalMessage", "UpdatingByGoals");
  export const CompletedGoals: MessageKey = new MessageKey("GoalMessage", "CompletedGoals");
  export const Progress: MessageKey = new MessageKey("GoalMessage", "Progress");
}

export namespace GoalOperation {
  export const Save : Operations.ExecuteSymbol<GoalEntity> = registerSymbol("Operation", "GoalOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<GoalEntity> = registerSymbol("Operation", "GoalOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<GoalEntity> = registerSymbol("Operation", "GoalOperation.Move");
  export const Delete : Operations.DeleteSymbol<GoalEntity> = registerSymbol("Operation", "GoalOperation.Delete");
}

export interface IProjectScope extends Entities.Entity {
  domain: Entities.Lite<Project.IDomainEntity> | null;
  parent: Entities.Lite<IProjectScope> | null;
  routeId: string | null;
  title: string;
}

export const NewNodePosition: EnumType<NewNodePosition> = new EnumType<NewNodePosition>("NewNodePosition");
export type NewNodePosition =
  "SiblingBefore" |
  "SiblingAfter" |
  "Child";

export const PSCImportModel: Type<PSCImportModel> = new Type<PSCImportModel>("PSCImportModel");
export interface PSCImportModel extends Entities.ModelEntity {
  Type: "PSCImportModel";
  domain: Entities.Lite<Project.IDomainEntity>;
  file: Files.FileEmbedded;
  updateExistingRecords: boolean;
}

export const PSCImportResultModel: Type<PSCImportResultModel> = new Type<PSCImportResultModel>("PSCImportResultModel");
export interface PSCImportResultModel extends Entities.ModelEntity {
  Type: "PSCImportResultModel";
  importedCount: number;
  alreadyExistsCount: number;
  errorCount: number;
  errors: Array<string>;
}

export namespace PSCMessage {
  export const ExpandLevel0: MessageKey = new MessageKey("PSCMessage", "ExpandLevel0");
  export const CollapseLevel0: MessageKey = new MessageKey("PSCMessage", "CollapseLevel0");
  export const PleaseConfirmYouWantToDeleteNode0WithAllSubNodes: MessageKey = new MessageKey("PSCMessage", "PleaseConfirmYouWantToDeleteNode0WithAllSubNodes");
  export const YouCanNotDeleteThisNodeBecauseSomeChildOfThisNodeAreLockedByOtherUsersLockedNodeRouteIdAre0: MessageKey = new MessageKey("PSCMessage", "YouCanNotDeleteThisNodeBecauseSomeChildOfThisNodeAreLockedByOtherUsersLockedNodeRouteIdAre0");
  export const ImportFromExcel: MessageKey = new MessageKey("PSCMessage", "ImportFromExcel");
  export const ExportToExcel: MessageKey = new MessageKey("PSCMessage", "ExportToExcel");
  export const _0RowsWereImported: MessageKey = new MessageKey("PSCMessage", "_0RowsWereImported");
  export const _0RowsHaveErrorAndAreNotImported: MessageKey = new MessageKey("PSCMessage", "_0RowsHaveErrorAndAreNotImported");
  export const _0RowsAlreadyExistAndAreNotImported: MessageKey = new MessageKey("PSCMessage", "_0RowsAlreadyExistAndAreNotImported");
  export const ParentOf0NotFound: MessageKey = new MessageKey("PSCMessage", "ParentOf0NotFound");
  export const PreviousNodeOf0NotFound: MessageKey = new MessageKey("PSCMessage", "PreviousNodeOf0NotFound");
  export const Because0IsARootNodeAndIsMissedImportProcessCannotContinuedAndIsStopped: MessageKey = new MessageKey("PSCMessage", "Because0IsARootNodeAndIsMissedImportProcessCannotContinuedAndIsStopped");
  export const ExcelTemplateIsNotDefined: MessageKey = new MessageKey("PSCMessage", "ExcelTemplateIsNotDefined");
  export const DownloadTemplate: MessageKey = new MessageKey("PSCMessage", "DownloadTemplate");
  export const ImportFromServiceTemplate: MessageKey = new MessageKey("PSCMessage", "ImportFromServiceTemplate");
  export const AddChild: MessageKey = new MessageKey("PSCMessage", "AddChild");
  export const InsertSibling: MessageKey = new MessageKey("PSCMessage", "InsertSibling");
  export const Child: MessageKey = new MessageKey("PSCMessage", "Child");
  export const Sibling: MessageKey = new MessageKey("PSCMessage", "Sibling");
  export const ChildOf0: MessageKey = new MessageKey("PSCMessage", "ChildOf0");
  export const SiblingOf0: MessageKey = new MessageKey("PSCMessage", "SiblingOf0");
  export const Chart: MessageKey = new MessageKey("PSCMessage", "Chart");
  export const RootNode: MessageKey = new MessageKey("PSCMessage", "RootNode");
  export const ShowDetail: MessageKey = new MessageKey("PSCMessage", "ShowDetail");
  export const HideDetail: MessageKey = new MessageKey("PSCMessage", "HideDetail");
  export const ScopeCatalogue: MessageKey = new MessageKey("PSCMessage", "ScopeCatalogue");
  export const Show: MessageKey = new MessageKey("PSCMessage", "Show");
  export const Hide: MessageKey = new MessageKey("PSCMessage", "Hide");
  export const SelectAnotherRowToSaveTheChanges: MessageKey = new MessageKey("PSCMessage", "SelectAnotherRowToSaveTheChanges");
  export const Row0ParentNodeOfId1NotFound: MessageKey = new MessageKey("PSCMessage", "Row0ParentNodeOfId1NotFound");
  export const Row0PreviousNodeOf1NotFound: MessageKey = new MessageKey("PSCMessage", "Row0PreviousNodeOf1NotFound");
  export const Row01IsNotSet: MessageKey = new MessageKey("PSCMessage", "Row01IsNotSet");
  export const Row0GoalNodeWithId1NotFound: MessageKey = new MessageKey("PSCMessage", "Row0GoalNodeWithId1NotFound");
  export const Row0DependentNodeWithId1NotFound: MessageKey = new MessageKey("PSCMessage", "Row0DependentNodeWithId1NotFound");
  export const Id0InFollowingRowsIsRepeated1: MessageKey = new MessageKey("PSCMessage", "Id0InFollowingRowsIsRepeated1");
  export const AccomplishedGoals: MessageKey = new MessageKey("PSCMessage", "AccomplishedGoals");
  export const Expand: MessageKey = new MessageKey("PSCMessage", "Expand");
  export const Collapse: MessageKey = new MessageKey("PSCMessage", "Collapse");
}

export const PSCMoveModel: Type<PSCMoveModel> = new Type<PSCMoveModel>("PSCMoveModel");
export interface PSCMoveModel extends Entities.ModelEntity {
  Type: "PSCMoveModel";
  moveTo: PSCMoveTo;
  sibling: Entities.Lite<IProjectScope>;
}

export const PSCMoveTo: EnumType<PSCMoveTo> = new EnumType<PSCMoveTo>("PSCMoveTo");
export type PSCMoveTo =
  "Before" |
  "After";

export const RequirementEntity: Type<RequirementEntity> = new Type<RequirementEntity>("Requirement");
export interface RequirementEntity extends Entities.Entity, IProjectScope {
  Type: "Requirement";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<RequirementEntity> | null;
  routeId: string | null;
  creationDate: string /*DateTime*/;
  type: RequirementType | null;
  priority: RequirementPriority | null;
  status: RequirementStatus | null;
  inOut: RequirementScope;
  source: string | null;
  title: string;
  targetGoals: Entities.MList<Entities.Lite<GoalEntity>>;
  estimation: EstimationSizeEntity | null;
  order: number | null;
  description: string | null;
  acceptanceCriteria: string | null;
  dependencies: Entities.MList<Entities.Lite<RequirementEntity>>;
}

export const RequirementFilterModel: Type<RequirementFilterModel> = new Type<RequirementFilterModel>("RequirementFilterModel");
export interface RequirementFilterModel extends Entities.ModelEntity {
  Type: "RequirementFilterModel";
  scope: RequirementScope | null;
}

export namespace RequirementMessage {
  export const Summary: MessageKey = new MessageKey("RequirementMessage", "Summary");
  export const Minimum: MessageKey = new MessageKey("RequirementMessage", "Minimum");
  export const Maximum: MessageKey = new MessageKey("RequirementMessage", "Maximum");
  export const PlanValue: MessageKey = new MessageKey("RequirementMessage", "PlanValue");
  export const RiskFactor: MessageKey = new MessageKey("RequirementMessage", "RiskFactor");
}

export namespace RequirementOperation {
  export const Save : Operations.ExecuteSymbol<RequirementEntity> = registerSymbol("Operation", "RequirementOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<RequirementEntity> = registerSymbol("Operation", "RequirementOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<RequirementEntity> = registerSymbol("Operation", "RequirementOperation.Move");
  export const Delete : Operations.DeleteSymbol<RequirementEntity> = registerSymbol("Operation", "RequirementOperation.Delete");
}

export const RequirementPriority: EnumType<RequirementPriority> = new EnumType<RequirementPriority>("RequirementPriority");
export type RequirementPriority =
  "MustHave" |
  "ShouldHave" |
  "CouldHave";

export const RequirementScope: EnumType<RequirementScope> = new EnumType<RequirementScope>("RequirementScope");
export type RequirementScope =
  "IN" |
  "OUT";

export const RequirementStatus: EnumType<RequirementStatus> = new EnumType<RequirementStatus>("RequirementStatus");
export type RequirementStatus =
  "New" |
  "Analyzed" |
  "Specified" |
  "Implemented" |
  "Tested" |
  "Accepted";

export const RequirementType: EnumType<RequirementType> = new EnumType<RequirementType>("RequirementType");
export type RequirementType =
  "Funcitonal" |
  "NonFunctional" |
  "Constraint";

export const RiskAssumptionMixin: Type<RiskAssumptionMixin> = new Type<RiskAssumptionMixin>("RiskAssumptionMixin");
export interface RiskAssumptionMixin extends Entities.MixinEntity {
  Type: "RiskAssumptionMixin";
  assumption: Entities.Lite<AssumptionEntity> | null;
}

export const ServiceEntity: Type<ServiceEntity> = new Type<ServiceEntity>("Service");
export interface ServiceEntity extends Entities.Entity, IProjectScope {
  Type: "Service";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ServiceEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  assignedTo: Entities.Lite<Base.PlanningRoleEntity> | null;
  estimation: number | null;
  otherInformation: string | null;
}

export const ServiceEstimationModel: Type<ServiceEstimationModel> = new Type<ServiceEstimationModel>("ServiceEstimationModel");
export interface ServiceEstimationModel extends Entities.ModelEntity {
  Type: "ServiceEstimationModel";
  domain: Entities.Lite<Project.IDomainEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  numberOfWeeks: number;
  hoursPerWeek: number;
  totalValue: number;
}

export namespace ServiceMessage {
  export const CalculateEstimation: MessageKey = new MessageKey("ServiceMessage", "CalculateEstimation");
}

export namespace ServiceOperation {
  export const Save : Operations.ExecuteSymbol<ServiceEntity> = registerSymbol("Operation", "ServiceOperation.Save");
  export const ImportServiceTemplate : Operations.ExecuteSymbol<Project.IDomainEntity> = registerSymbol("Operation", "ServiceOperation.ImportServiceTemplate");
  export const CreateSibling : Operations.ExecuteSymbol<ServiceEntity> = registerSymbol("Operation", "ServiceOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ServiceEntity> = registerSymbol("Operation", "ServiceOperation.Move");
  export const Delete : Operations.DeleteSymbol<ServiceEntity> = registerSymbol("Operation", "ServiceOperation.Delete");
}

export const ServiceTemplateEntity: Type<ServiceTemplateEntity> = new Type<ServiceTemplateEntity>("ServiceTemplate");
export interface ServiceTemplateEntity extends Entities.Entity, IProjectScope {
  Type: "ServiceTemplate";
  domain: Entities.Lite<Project.IDomainEntity> | null;
  parent: Entities.Lite<ServiceTemplateEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  estimation: number | null;
  otherInformation: string | null;
}

export namespace ServiceTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ServiceTemplateEntity> = registerSymbol("Operation", "ServiceTemplateOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ServiceTemplateEntity> = registerSymbol("Operation", "ServiceTemplateOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ServiceTemplateEntity> = registerSymbol("Operation", "ServiceTemplateOperation.Move");
  export const Delete : Operations.DeleteSymbol<ServiceTemplateEntity> = registerSymbol("Operation", "ServiceTemplateOperation.Delete");
}

export namespace SizeOperation {
  export const Save : Operations.ExecuteSymbol<EstimationSizeEntity> = registerSymbol("Operation", "SizeOperation.Save");
  export const Delete : Operations.DeleteSymbol<EstimationSizeEntity> = registerSymbol("Operation", "SizeOperation.Delete");
}

