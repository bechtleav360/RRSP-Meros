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
import * as WorkPackage from '../WorkPackage/Meros.Planning.WorkPackage'
import * as Base from '../Base/Meros.Planning.Base'
import * as Risk from '../../Meros.Risk/Meros.Risk'

export interface IProjectScope {
  saving?: Promise<void> | "saved" | "error";
}

export interface ProjectGoalEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ProjectRequirementEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ProjectAssumptionEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ProjectConstraintEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ProjectDeliverableEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ProjectServiceEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ProjectChangeRequestEntity {
  saving?: Promise<void> | "saved" | "error";
}

export interface ServiceTemplateEntity {
  saving?: Promise<void> | "saved" | "error";
}

export namespace AssumptionMessage {
  export const RiskFromAssumption0: MessageKey = new MessageKey("AssumptionMessage", "RiskFromAssumption0");
}

export const AssumptionStatus: EnumType<AssumptionStatus> = new EnumType<AssumptionStatus>("AssumptionStatus");
export type AssumptionStatus =
  "Open" |
  "InProgress" |
  "Done" |
  "OnHold";

export namespace ChangeRequestFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "ChangeRequestFileType.ReportFile");
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "ChangeRequestFileType.Attachment");
}

export namespace ChangeRequestMessage {
  export const ChangeRequestTemplateNotFound: MessageKey = new MessageKey("ChangeRequestMessage", "ChangeRequestTemplateNotFound");
  export const Generate: MessageKey = new MessageKey("ChangeRequestMessage", "Generate");
  export const Comments: MessageKey = new MessageKey("ChangeRequestMessage", "Comments");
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

export const ProjectAssumptionEntity: Type<ProjectAssumptionEntity> = new Type<ProjectAssumptionEntity>("ProjectAssumption");
export interface ProjectAssumptionEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectAssumption";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ProjectAssumptionEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  validatedBy: Entities.Lite<Project.IDomainMember> | null;
  deadline: string /*DateOnly*/ | null;
  validationStatus: AssumptionStatus | null;
  otherInformation: string | null;
  isRisk: boolean;
}

export namespace ProjectAssumptionOperation {
  export const CreateRiskFromAssumption : Operations.ConstructSymbol_From<Risk.RiskEntity, ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.CreateRiskFromAssumption");
  export const Save : Operations.ExecuteSymbol<ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.Move");
  export const Delete : Operations.DeleteSymbol<ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.Delete");
}

export const ProjectChangeRequestCommentEntity: Type<ProjectChangeRequestCommentEntity> = new Type<ProjectChangeRequestCommentEntity>("ProjectChangeRequestComment");
export interface ProjectChangeRequestCommentEntity extends Entities.Entity {
  Type: "ProjectChangeRequestComment";
  changeRequest: Entities.Lite<ProjectChangeRequestEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateTime*/;
  comment: string;
}

export namespace ProjectChangeRequestCommentOperation {
  export const Save : Operations.ExecuteSymbol<ProjectChangeRequestCommentEntity> = registerSymbol("Operation", "ProjectChangeRequestCommentOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectChangeRequestCommentEntity> = registerSymbol("Operation", "ProjectChangeRequestCommentOperation.Delete");
}

export const ProjectChangeRequestEntity: Type<ProjectChangeRequestEntity> = new Type<ProjectChangeRequestEntity>("ProjectChangeRequest");
export interface ProjectChangeRequestEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectChangeRequest";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ProjectChangeRequestEntity> | null;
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

export namespace ProjectChangeRequestOperation {
  export const Create : Operations.ConstructSymbol_Simple<ProjectChangeRequestEntity> = registerSymbol("Operation", "ProjectChangeRequestOperation.Create");
  export const Save : Operations.ExecuteSymbol<ProjectChangeRequestEntity> = registerSymbol("Operation", "ProjectChangeRequestOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectChangeRequestEntity> = registerSymbol("Operation", "ProjectChangeRequestOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectChangeRequestEntity> = registerSymbol("Operation", "ProjectChangeRequestOperation.Move");
  export const Generate : Operations.ExecuteSymbol<ProjectChangeRequestEntity> = registerSymbol("Operation", "ProjectChangeRequestOperation.Generate");
  export const Delete : Operations.DeleteSymbol<ProjectChangeRequestEntity> = registerSymbol("Operation", "ProjectChangeRequestOperation.Delete");
}

export const ProjectChangeRequestTemplateEntity: Type<ProjectChangeRequestTemplateEntity> = new Type<ProjectChangeRequestTemplateEntity>("ProjectChangeRequestTemplate");
export interface ProjectChangeRequestTemplateEntity extends Entities.Entity {
  Type: "ProjectChangeRequestTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ProjectChangeRequestTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectChangeRequestTemplateEntity> = registerSymbol("Operation", "ProjectChangeRequestTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectChangeRequestTemplateEntity> = registerSymbol("Operation", "ProjectChangeRequestTemplateOperation.Delete");
}

export const ProjectConstraintEntity: Type<ProjectConstraintEntity> = new Type<ProjectConstraintEntity>("ProjectConstraint");
export interface ProjectConstraintEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectConstraint";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ProjectConstraintEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  owner: Entities.Lite<Project.IDomainMember> | null;
  otherInformation: string | null;
  isEvent: boolean;
  eventDate: string /*DateOnly*/ | null;
  event: Entities.Lite<WorkPackage.EventEntity> | null;
}

export namespace ProjectConstraintOperation {
  export const Save : Operations.ExecuteSymbol<ProjectConstraintEntity> = registerSymbol("Operation", "ProjectConstraintOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectConstraintEntity> = registerSymbol("Operation", "ProjectConstraintOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectConstraintEntity> = registerSymbol("Operation", "ProjectConstraintOperation.Move");
  export const Delete : Operations.DeleteSymbol<ProjectConstraintEntity> = registerSymbol("Operation", "ProjectConstraintOperation.Delete");
}

export const ProjectDeliverableEntity: Type<ProjectDeliverableEntity> = new Type<ProjectDeliverableEntity>("ProjectDeliverable");
export interface ProjectDeliverableEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectDeliverable";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ProjectDeliverableEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  owner: Entities.Lite<Project.IDomainMember> | null;
  otherInformation: string | null;
}

export namespace ProjectDeliverableOperation {
  export const Save : Operations.ExecuteSymbol<ProjectDeliverableEntity> = registerSymbol("Operation", "ProjectDeliverableOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectDeliverableEntity> = registerSymbol("Operation", "ProjectDeliverableOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectDeliverableEntity> = registerSymbol("Operation", "ProjectDeliverableOperation.Move");
  export const Delete : Operations.DeleteSymbol<ProjectDeliverableEntity> = registerSymbol("Operation", "ProjectDeliverableOperation.Delete");
}

export const ProjectRequirementEntity: Type<ProjectRequirementEntity> = new Type<ProjectRequirementEntity>("ProjectRequirement");
export interface ProjectRequirementEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectRequirement";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ProjectRequirementEntity> | null;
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
  dependencies: Entities.MList<Entities.Lite<ProjectRequirementEntity>>;
}

export namespace ProjectRequirementOperation {
  export const Save : Operations.ExecuteSymbol<ProjectRequirementEntity> = registerSymbol("Operation", "ProjectRequirementOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectRequirementEntity> = registerSymbol("Operation", "ProjectRequirementOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectRequirementEntity> = registerSymbol("Operation", "ProjectRequirementOperation.Move");
  export const Delete : Operations.DeleteSymbol<ProjectRequirementEntity> = registerSymbol("Operation", "ProjectRequirementOperation.Delete");
}

export const ProjectServiceEntity: Type<ProjectServiceEntity> = new Type<ProjectServiceEntity>("ProjectService");
export interface ProjectServiceEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectService";
  domain: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<ProjectServiceEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  assignedTo: Entities.Lite<Base.PlanningRoleEntity> | null;
  estimation: number | null;
  otherInformation: string | null;
}

export namespace ProjectServiceMessage {
  export const CalculateEstimation: MessageKey = new MessageKey("ProjectServiceMessage", "CalculateEstimation");
}

export namespace ProjectServiceOperation {
  export const Save : Operations.ExecuteSymbol<ProjectServiceEntity> = registerSymbol("Operation", "ProjectServiceOperation.Save");
  export const ImportServiceTemplate : Operations.ExecuteSymbol<Project.ProjectEntity> = registerSymbol("Operation", "ProjectServiceOperation.ImportServiceTemplate");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectServiceEntity> = registerSymbol("Operation", "ProjectServiceOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectServiceEntity> = registerSymbol("Operation", "ProjectServiceOperation.Move");
  export const Delete : Operations.DeleteSymbol<ProjectServiceEntity> = registerSymbol("Operation", "ProjectServiceOperation.Delete");
}

export const PSCImportModel: Type<PSCImportModel> = new Type<PSCImportModel>("PSCImportModel");
export interface PSCImportModel extends Entities.ModelEntity {
  Type: "PSCImportModel";
  project: Entities.Lite<Project.IDomainEntity>;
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
  export const _0RowsAreImported: MessageKey = new MessageKey("PSCMessage", "_0RowsAreImported");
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

export const PSCType: EnumType<PSCType> = new EnumType<PSCType>("PSCType");
export type PSCType =
  "Goals" |
  "Requirements" |
  "Assumptions" |
  "Constraints" |
  "Deliverables" |
  "Services" |
  "ChangeRequests";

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
  assumption: Entities.Lite<ProjectAssumptionEntity> | null;
}

export const ServiceEstimationModel: Type<ServiceEstimationModel> = new Type<ServiceEstimationModel>("ServiceEstimationModel");
export interface ServiceEstimationModel extends Entities.ModelEntity {
  Type: "ServiceEstimationModel";
  project: Entities.Lite<Project.ProjectEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  numberOfWeeks: number;
  hoursPerWeek: number;
  totalValue: number;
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

