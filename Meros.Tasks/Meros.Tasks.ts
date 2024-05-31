//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Rules from '../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Project from '../Meros.Project/Meros.Project'
import * as Eval from '../../Framework/Extensions/Signum.Eval/Signum.Eval'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'
import * as Processes from '../../Framework/Extensions/Signum.Processes/Signum.Processes'
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'

export interface IDynamicTaskScript {}

export module AccessTokenTask {
  export const TFS : Project.AccessTokenTypeSymbol = registerSymbol("AccessTokenType", "AccessTokenTask.TFS");
  export const JIRA : Project.AccessTokenTypeSymbol = registerSymbol("AccessTokenType", "AccessTokenTask.JIRA");
}

export module AttachmentAlert {
  export const AttachmentCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AttachmentAlert.AttachmentCreated");
  export const AttachmentDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AttachmentAlert.AttachmentDeleted");
}

export module AttachmentAlertMessage {
  export const NewAttachmentTargetCreatedIn0 = new MessageKey("AttachmentAlertMessage", "NewAttachmentTargetCreatedIn0");
  export const AttachmentTarget0DeletedIn1 = new MessageKey("AttachmentAlertMessage", "AttachmentTarget0DeletedIn1");
}

export const AttachmentEntity = new Type<AttachmentEntity>("Attachment");
export interface AttachmentEntity extends Entities.Entity {
  Type: "Attachment";
  task: Entities.Lite<TaskEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  creationDate: string /*DateTime*/;
  comment: Entities.Lite<CommentEntity> | null;
  file: Files.FilePathEmbedded;
  type: AttachmentType;
  tfsLegacyId: string /*Guid*/ | null;
  jiraLegacyId: string | null;
}

export module AttachmentFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "AttachmentFileType.Attachment");
}

export module AttachmentOperation {
  export const Save : Operations.ExecuteSymbol<AttachmentEntity> = registerSymbol("Operation", "AttachmentOperation.Save");
  export const Delete : Operations.DeleteSymbol<AttachmentEntity> = registerSymbol("Operation", "AttachmentOperation.Delete");
}

export const AttachmentType = new EnumType<AttachmentType>("AttachmentType");
export type AttachmentType =
  "File" |
  "Image" |
  "InlineImage";

export const BoardEntity = new Type<BoardEntity>("Board");
export interface BoardEntity extends Entities.Entity {
  Type: "Board";
  name: string;
  state: BoardState;
  project: Entities.Lite<Project.ProjectEntity>;
  tfsLegacyId: string /*Guid*/ | null;
  jiraLegacyId: string | null;
  columns: Entities.MList<Entities.Lite<ColumnEntity>>;
}

export const BoardFilterModel = new Type<BoardFilterModel>("BoardFilterModel");
export interface BoardFilterModel extends Entities.ModelEntity {
  Type: "BoardFilterModel";
  search: string | null;
  assignedTo: Entities.Lite<Authorization.UserEntity> | null;
  parentTask: Entities.Lite<TaskEntity> | null;
  parentTaskRoute: string | null;
  labels: Entities.MList<LabelEntity>;
}

export module BoardMessage {
  export const NoBoardsMaybeThe0IsDiscardedOrYouAreNotMemberOFThe1 = new MessageKey("BoardMessage", "NoBoardsMaybeThe0IsDiscardedOrYouAreNotMemberOFThe1");
  export const CreateTaskWithMeAsOwner = new MessageKey("BoardMessage", "CreateTaskWithMeAsOwner");
  export const ThereAre0TasksArchivedAsDoneAnd1TaskArchivedAsDiscardedIn23 = new MessageKey("BoardMessage", "ThereAre0TasksArchivedAsDoneAnd1TaskArchivedAsDiscardedIn23");
  export const MachingTheFilters = new MessageKey("BoardMessage", "MachingTheFilters");
  export const ArchivedAfter0Days = new MessageKey("BoardMessage", "ArchivedAfter0Days");
  export const NoOne = new MessageKey("BoardMessage", "NoOne");
  export const None = new MessageKey("BoardMessage", "None");
  export const ShowOnlyBillableTasks = new MessageKey("BoardMessage", "ShowOnlyBillableTasks");
  export const AllTasks = new MessageKey("BoardMessage", "AllTasks");
  export const BillableTasks = new MessageKey("BoardMessage", "BillableTasks");
  export const NotBillableTasks = new MessageKey("BoardMessage", "NotBillableTasks");
}

export module BoardOperation {
  export const Save : Operations.ExecuteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Save");
  export const Discard : Operations.ExecuteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Discard");
  export const Reactivate : Operations.ExecuteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Reactivate");
  export const CreateBoardFromProject : Operations.ConstructSymbol_From<BoardEntity, Project.ProjectEntity> = registerSymbol("Operation", "BoardOperation.CreateBoardFromProject");
  export const Delete : Operations.DeleteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Delete");
  export const ArchiveTasksAndDeleteAll : Operations.DeleteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.ArchiveTasksAndDeleteAll");
}

export const BoardState = new EnumType<BoardState>("BoardState");
export type BoardState =
  "Active" |
  "Discarded";

export const ColumnEntity = new Type<ColumnEntity>("Column");
export interface ColumnEntity extends Entities.Entity {
  Type: "Column";
  name: string;
  tfsLegacyId: string /*Guid*/ | null;
  jiraLegacyId: string | null;
  legacyWorkItemType: string | null;
  project: Entities.Lite<Project.ProjectEntity>;
  archiveTasksOlderThan: number | null;
  assignedToMandatory: boolean;
  automaticallyAssignTo: Entities.Lite<Authorization.UserEntity> | null;
}

export module ColumnOperation {
  export const Save : Operations.ExecuteSymbol<ColumnEntity> = registerSymbol("Operation", "ColumnOperation.Save");
  export const ArchiveAllTasks : Operations.ExecuteSymbol<ColumnEntity> = registerSymbol("Operation", "ColumnOperation.ArchiveAllTasks");
  export const Delete : Operations.DeleteSymbol<ColumnEntity> = registerSymbol("Operation", "ColumnOperation.Delete");
}

export module CommentAlert {
  export const CommentCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "CommentAlert.CommentCreated");
  export const CommentModified : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "CommentAlert.CommentModified");
  export const CommentDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "CommentAlert.CommentDeleted");
}

export module CommentAlertMessage {
  export const NewCommentTargetCreatedIn0 = new MessageKey("CommentAlertMessage", "NewCommentTargetCreatedIn0");
  export const CommentTargetModifiedIn0 = new MessageKey("CommentAlertMessage", "CommentTargetModifiedIn0");
  export const CommentTarget0DeletedIn1 = new MessageKey("CommentAlertMessage", "CommentTarget0DeletedIn1");
}

export const CommentEntity = new Type<CommentEntity>("Comment");
export interface CommentEntity extends Entities.Entity, ITextWithImagesEntity {
  Type: "Comment";
  user: Entities.Lite<Authorization.UserEntity>;
  creationDate: string /*DateTime*/;
  task: Entities.Lite<TaskEntity>;
  legacyId: number | null;
  text: string;
}

export module CommentOperation {
  export const Save : Operations.ExecuteSymbol<CommentEntity> = registerSymbol("Operation", "CommentOperation.Save");
  export const Delete : Operations.DeleteSymbol<CommentEntity> = registerSymbol("Operation", "CommentOperation.Delete");
}

export module DevelopmentProcess {
  export const SyncProjects : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "DevelopmentProcess.SyncProjects");
  export const ArchiveTasks : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "DevelopmentProcess.ArchiveTasks");
}

export module DevelopmentTask {
  export const SyncProjects : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "DevelopmentTask.SyncProjects");
  export const ArchiveTasks : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "DevelopmentTask.ArchiveTasks");
}

export const DueDateState = new EnumType<DueDateState>("DueDateState");
export type DueDateState =
  "OnTime" |
  "Warning" |
  "Danger" |
  "Overdue";

export const DynamicTaskScriptEntity = new Type<DynamicTaskScriptEntity>("DynamicTaskScript");
export interface DynamicTaskScriptEntity extends Entities.Entity {
  Type: "DynamicTaskScript";
  name: string;
  order: number;
  project: Entities.Lite<Project.ProjectEntity>;
  eval: DynamicTaskScriptEval;
}

export const DynamicTaskScriptEval = new Type<DynamicTaskScriptEval>("DynamicTaskScriptEval");
export interface DynamicTaskScriptEval extends Eval.EvalEmbedded<IDynamicTaskScript> {
  Type: "DynamicTaskScriptEval";
}

export module DynamicTaskScriptOperation {
  export const Save : Operations.ExecuteSymbol<DynamicTaskScriptEntity> = registerSymbol("Operation", "DynamicTaskScriptOperation.Save");
  export const Delete : Operations.DeleteSymbol<DynamicTaskScriptEntity> = registerSymbol("Operation", "DynamicTaskScriptOperation.Delete");
}

export interface ITextWithImagesEntity extends Entities.Entity {
  textWithImages: string | null;
}

export const LabelEntity = new Type<LabelEntity>("Label");
export interface LabelEntity extends Entities.Entity {
  Type: "Label";
  name: string;
  tfsLegacyId: string /*Guid*/ | null;
  jiraLegacyId: string | null;
  color: string | null;
  project: Entities.Lite<Project.ProjectEntity>;
  type: LabelTypeEntity | null;
  state: LabelState;
  sprintStart: string /*DateOnly*/ | null;
  sprintEnd: string /*DateOnly*/ | null;
  forPlanning: boolean;
}

export const LabelKind = new EnumType<LabelKind>("LabelKind");
export type LabelKind =
  "Team" |
  "Iteration" |
  "TaskType" |
  "Billable";

export const LabelLiteModel = new Type<LabelLiteModel>("LabelLiteModel");
export interface LabelLiteModel extends Entities.ModelEntity {
  Type: "LabelLiteModel";
  name: string;
  color: string | null;
  type: LabelTypeEntity | null;
}

export module LabelMessage {
  export const SettingTheTypeGroupsLabelsTogetherInADropDownList = new MessageKey("LabelMessage", "SettingTheTypeGroupsLabelsTogetherInADropDownList");
  export const WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration = new MessageKey("LabelMessage", "WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration");
  export const ControlsTheDropDownListsThatWillBeShownInATaskBoard = new MessageKey("LabelMessage", "ControlsTheDropDownListsThatWillBeShownInATaskBoard");
}

export module LabelOperation {
  export const Save : Operations.ExecuteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Save");
  export const Discard : Operations.ExecuteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Discard");
  export const Reactivate : Operations.ExecuteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Reactivate");
  export const DeleteWithAlternative : Operations.DeleteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.DeleteWithAlternative");
  export const Delete : Operations.DeleteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Delete");
}

export const LabelState = new EnumType<LabelState>("LabelState");
export type LabelState =
  "Active" |
  "Discarded";

export const LabelTypeEntity = new Type<LabelTypeEntity>("LabelType");
export interface LabelTypeEntity extends Entities.Entity {
  Type: "LabelType";
  name: string;
  kind: LabelKind | null;
}

export module LabelTypeOperation {
  export const Save : Operations.ExecuteSymbol<LabelTypeEntity> = registerSymbol("Operation", "LabelTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<LabelTypeEntity> = registerSymbol("Operation", "LabelTypeOperation.Delete");
}

export const NotificationType = new EnumType<NotificationType>("NotificationType");
export type NotificationType =
  "Created" |
  "Modified" |
  "Moved" |
  "Commented" |
  "Attached" |
  "Done" |
  "Discarded" |
  "Unarchived";

export const ProjectSynchronizationType = new EnumType<ProjectSynchronizationType>("ProjectSynchronizationType");
export type ProjectSynchronizationType =
  "TFS" |
  "JIRA";

export const ProjectTaskMixin = new Type<ProjectTaskMixin>("ProjectTaskMixin");
export interface ProjectTaskMixin extends Entities.MixinEntity {
  Type: "ProjectTaskMixin";
  projectPrefix: string;
  tfsLegacyId: string /*Guid*/ | null;
  syncIntegration: SyncIntegrationEmbedded | null;
  labelTypes: Entities.MList<LabelTypeEntity>;
  workLogCommentMandatory: boolean;
  shareWorkLogsBetweenMembers: boolean;
  addNewUsersAutomatically: boolean;
  hidePriority: boolean;
  complexTaskCreate: boolean;
  dueDateDanger: number;
  dueDateWarning: number;
  trackTaskAssignedLogs: boolean;
  dontShowInMyProjectsDropDownMenu: boolean;
  alignNewWorklogsToSlotsOf15Mins: boolean;
  allowCreateWorkLogOnClosedTask: boolean;
}

export module ProjectWorkingOperation {
  export const Sync : Operations.ConstructSymbol_From<SynchronizationEntity, Project.ProjectEntity> = registerSymbol("Operation", "ProjectWorkingOperation.Sync");
}

export const SupervisedUserEntity = new Type<SupervisedUserEntity>("SupervisedUser");
export interface SupervisedUserEntity extends Entities.Entity {
  Type: "SupervisedUser";
  supervisor: Entities.Lite<Authorization.UserEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
}

export module SupervisedUserOperation {
  export const Save : Operations.ExecuteSymbol<SupervisedUserEntity> = registerSymbol("Operation", "SupervisedUserOperation.Save");
  export const Delete : Operations.DeleteSymbol<SupervisedUserEntity> = registerSymbol("Operation", "SupervisedUserOperation.Delete");
}

export module SyncCondition {
  export const FullSynchronization : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "SyncCondition.FullSynchronization");
}

export const SynchronizationEntity = new Type<SynchronizationEntity>("Synchronization");
export interface SynchronizationEntity extends Entities.Entity {
  Type: "Synchronization";
  maxDate: string /*DateOnly*/;
  transactionStart: string /*DateTime*/;
  project: Entities.Lite<Project.ProjectEntity>;
  numChanges: number | null;
}

export module SynchronizationMessage {
  export const ApplicationConfigurationEntity = new MessageKey("SynchronizationMessage", "ApplicationConfigurationEntity");
}

export const SyncIntegrationEmbedded = new Type<SyncIntegrationEmbedded>("SyncIntegrationEmbedded");
export interface SyncIntegrationEmbedded extends Entities.EmbeddedEntity {
  Type: "SyncIntegrationEmbedded";
  synchronizationType: ProjectSynchronizationType;
  url: string;
  projectName: string;
}

export module TaskAlert {
  export const NewTaskCreatedForYou : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.NewTaskCreatedForYou");
  export const NewTaskAssignedToYou : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.NewTaskAssignedToYou");
  export const NoLongerAssignedToTask : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.NoLongerAssignedToTask");
  export const YourTaskHasBeenModified : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.YourTaskHasBeenModified");
  export const YourTaskHasBeenDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.YourTaskHasBeenDeleted");
  export const YourTaskHasBeenDeletedWithAlternative : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.YourTaskHasBeenDeletedWithAlternative");
  export const YourTaskHasBeenMoved : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.YourTaskHasBeenMoved");
  export const YourTaskHasBeenDiscarded : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.YourTaskHasBeenDiscarded");
  export const YourTaskHasBeenReactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.YourTaskHasBeenReactivated");
  export const NewTaskCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.NewTaskCreated");
  export const TaskAssignedToChanged : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskAssignedToChanged");
  export const TaskHasBeenModified : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskHasBeenModified");
  export const TaskHasBeenDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskHasBeenDeleted");
  export const TaskHasBeenDeletedWithAlternative : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskHasBeenDeletedWithAlternative");
  export const TaskHasBeenMoved : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskHasBeenMoved");
  export const TaskHasBeenDiscarded : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskHasBeenDiscarded");
  export const TaskHasBeenReactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskHasBeenReactivated");
  export const YourTaskPriorityChanged : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.YourTaskPriorityChanged");
  export const TaskPriorityChanged : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskPriorityChanged");
  export const TaskBudgetWarning : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskBudgetWarning");
  export const TaskBudgetExceedsLimit : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskAlert.TaskBudgetExceedsLimit");
}

export module TaskAlertMessage {
  export const TargetHasBeenCreatedForYou = new MessageKey("TaskAlertMessage", "TargetHasBeenCreatedForYou");
  export const YouHaveBeenAssignedToTarget = new MessageKey("TaskAlertMessage", "YouHaveBeenAssignedToTarget");
  export const YouAreNoLongerAssignedToTarget = new MessageKey("TaskAlertMessage", "YouAreNoLongerAssignedToTarget");
  export const YourTaskTargetHasBeenModified = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenModified");
  export const YourTaskTarget0HasBeenDeleted = new MessageKey("TaskAlertMessage", "YourTaskTarget0HasBeenDeleted");
  export const YourTaskTarget0HasBeenDeletedWith1AsAlternative = new MessageKey("TaskAlertMessage", "YourTaskTarget0HasBeenDeletedWith1AsAlternative");
  export const YourTaskTargetHasBeenMovedTo0 = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenMovedTo0");
  export const YourTaskTargetHasBeenDiscarded = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenDiscarded");
  export const YourTaskTargetHasBeenReactivated = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenReactivated");
  export const TargetHasBeenCreated = new MessageKey("TaskAlertMessage", "TargetHasBeenCreated");
  export const TargetHasBeenAssignedTo0Was1 = new MessageKey("TaskAlertMessage", "TargetHasBeenAssignedTo0Was1");
  export const TargetHasBeenModified = new MessageKey("TaskAlertMessage", "TargetHasBeenModified");
  export const Target0HasBeenDeleted = new MessageKey("TaskAlertMessage", "Target0HasBeenDeleted");
  export const Target0HasBeenDeletedWith1AsAlternative = new MessageKey("TaskAlertMessage", "Target0HasBeenDeletedWith1AsAlternative");
  export const TargetHasBeenMovedTo0 = new MessageKey("TaskAlertMessage", "TargetHasBeenMovedTo0");
  export const TargetHasBeenDiscarded = new MessageKey("TaskAlertMessage", "TargetHasBeenDiscarded");
  export const TargetHasBeenReactivated = new MessageKey("TaskAlertMessage", "TargetHasBeenReactivated");
  export const ThePriorityOfTargetHasChangedFrom0To1 = new MessageKey("TaskAlertMessage", "ThePriorityOfTargetHasChangedFrom0To1");
  export const ThePriorityOfYourTaskTargetHasChangedFrom0To1 = new MessageKey("TaskAlertMessage", "ThePriorityOfYourTaskTargetHasChangedFrom0To1");
  export const Consumed0HoursOf1HoursThatAssignedToTarget = new MessageKey("TaskAlertMessage", "Consumed0HoursOf1HoursThatAssignedToTarget");
  export const _0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit = new MessageKey("TaskAlertMessage", "_0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit");
}

export const TaskAssignedLogEntity = new Type<TaskAssignedLogEntity>("TaskAssignedLog");
export interface TaskAssignedLogEntity extends Entities.Entity {
  Type: "TaskAssignedLog";
  startDate: string /*DateTime*/;
  endDate: string /*DateTime*/ | null;
  assignedTo: Entities.Lite<Authorization.UserEntity>;
  task: Entities.Lite<TaskEntity>;
}

export const TaskBudgetEmbedded = new Type<TaskBudgetEmbedded>("TaskBudgetEmbedded");
export interface TaskBudgetEmbedded extends Entities.EmbeddedEntity {
  Type: "TaskBudgetEmbedded";
  creator: Entities.Lite<Authorization.UserEntity>;
  hours: number;
  limitWorkLogsToBudget: boolean;
}

export const TaskConfigEmbedded = new Type<TaskConfigEmbedded>("TaskConfigEmbedded");
export interface TaskConfigEmbedded extends Entities.EmbeddedEntity {
  Type: "TaskConfigEmbedded";
  minTaskNumber: number;
  tFSGitUrl: string | null;
  tFSAccessToken: string | null;
  cacheReposAndTeams: number;
}

export const TaskEntity = new Type<TaskEntity>("Task");
export interface TaskEntity extends Entities.Entity, ITextWithImagesEntity {
  Type: "Task";
  creationDate: string /*DateTime*/;
  createdBy: Entities.Lite<Authorization.UserEntity>;
  project: Entities.Lite<Project.ProjectEntity>;
  taskNumber: number;
  title: string;
  description: string | null;
  column: ColumnEntity | null;
  state: TaskState;
  archivedOn: string /*DateTime*/ | null;
  order: number | null;
  dueDate: string /*DateTime*/ | null;
  priority: TaskPriority | null;
  effort: number | null;
  labels: Entities.MList<LabelEntity>;
  assignedTo: Entities.Lite<Authorization.UserEntity> | null;
  fromTask: Entities.Lite<TaskEntity> | null;
  fromTaskRelationship: TaskRelationshipType | null;
  avoidConsecutiveWorkLimit: boolean;
  alwaysOnTop: boolean;
  selectWorkLogCommentFromList: boolean;
  commentList: string | null;
  budget: TaskBudgetEmbedded | null;
}

export module TaskMessage {
  export const CreateTask = new MessageKey("TaskMessage", "CreateTask");
  export const Create = new MessageKey("TaskMessage", "Create");
  export const Comment = new MessageKey("TaskMessage", "Comment");
  export const DropHere = new MessageKey("TaskMessage", "DropHere");
  export const Uploading = new MessageKey("TaskMessage", "Uploading");
  export const Relationships = new MessageKey("TaskMessage", "Relationships");
  export const Column0ArchivesTasksAsDone = new MessageKey("TaskMessage", "Column0ArchivesTasksAsDone");
  export const Column0ArchivesTasksAsDiscarded = new MessageKey("TaskMessage", "Column0ArchivesTasksAsDiscarded");
  export const ChildTasks = new MessageKey("TaskMessage", "ChildTasks");
  export const ParentTask = new MessageKey("TaskMessage", "ParentTask");
  export const DescendantTasks = new MessageKey("TaskMessage", "DescendantTasks");
  export const AncestorTasks = new MessageKey("TaskMessage", "AncestorTasks");
  export const BilledTask = new MessageKey("TaskMessage", "BilledTask");
  export const Include0 = new MessageKey("TaskMessage", "Include0");
  export const Migrate = new MessageKey("TaskMessage", "Migrate");
  export const AreYouSureYouWantoToArchiveAllTheTasksIn0 = new MessageKey("TaskMessage", "AreYouSureYouWantoToArchiveAllTheTasksIn0");
  export const OnlyApplicable = new MessageKey("TaskMessage", "OnlyApplicable");
  export const OnlyActive = new MessageKey("TaskMessage", "OnlyActive");
  export const ToStr = new MessageKey("TaskMessage", "ToStr");
  export const ProjectForNewTask = new MessageKey("TaskMessage", "ProjectForNewTask");
  export const PleaseSelectTheProjectForTheNewTask = new MessageKey("TaskMessage", "PleaseSelectTheProjectForTheNewTask");
  export const OnlyFrom0 = new MessageKey("TaskMessage", "OnlyFrom0");
  export const TheWorkLogsBelongToDifferentTasks0 = new MessageKey("TaskMessage", "TheWorkLogsBelongToDifferentTasks0");
  export const Project0HasNoLabelsWithTypeBillable = new MessageKey("TaskMessage", "Project0HasNoLabelsWithTypeBillable");
  export const SelectNewBillableLabel = new MessageKey("TaskMessage", "SelectNewBillableLabel");
  export const PleaseSelectALabelForTask0 = new MessageKey("TaskMessage", "PleaseSelectALabelForTask0");
  export const ChangeTheLabelInTheLocalTask = new MessageKey("TaskMessage", "ChangeTheLabelInTheLocalTask");
  export const ChangeTheLabelInAzureDevOpsWotkItem = new MessageKey("TaskMessage", "ChangeTheLabelInAzureDevOpsWotkItem");
  export const RecalculateBillableForAllSelectedWorkLogs = new MessageKey("TaskMessage", "RecalculateBillableForAllSelectedWorkLogs");
  export const InheritedLabelsWithType = new MessageKey("TaskMessage", "InheritedLabelsWithType");
  export const AncestorsBillableLabels = new MessageKey("TaskMessage", "AncestorsBillableLabels");
  export const Change = new MessageKey("TaskMessage", "Change");
  export const ThisRuleWillApplyToNewWorkLogs = new MessageKey("TaskMessage", "ThisRuleWillApplyToNewWorkLogs");
  export const ThisRuleWillApplyToNewWorkLogsFrom01 = new MessageKey("TaskMessage", "ThisRuleWillApplyToNewWorkLogsFrom01");
  export const InheritedLabelsWithoutType = new MessageKey("TaskMessage", "InheritedLabelsWithoutType");
  export const AssignedWorkLogsDuraitonIsMoreThanBudget = new MessageKey("TaskMessage", "AssignedWorkLogsDuraitonIsMoreThanBudget");
  export const Consumed0Of1TaskBudget2Rmaining = new MessageKey("TaskMessage", "Consumed0Of1TaskBudget2Rmaining");
  export const MoveTo = new MessageKey("TaskMessage", "MoveTo");
}

export const TaskMoveOptionsModel = new Type<TaskMoveOptionsModel>("TaskMoveOptionsModel");
export interface TaskMoveOptionsModel extends Entities.ModelEntity {
  Type: "TaskMoveOptionsModel";
  column: Entities.Lite<ColumnEntity>;
  next: Entities.Lite<TaskEntity> | null;
  previous: Entities.Lite<TaskEntity> | null;
  setAsLastTask: boolean;
}

export const TaskMoveProjectOptionsModel = new Type<TaskMoveProjectOptionsModel>("TaskMoveProjectOptionsModel");
export interface TaskMoveProjectOptionsModel extends Entities.ModelEntity {
  Type: "TaskMoveProjectOptionsModel";
  project: Entities.Lite<Project.ProjectEntity>;
}

export module TaskOperation {
  export const Save : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.Save");
  export const ArchiveDiscard : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.ArchiveDiscard");
  export const ArchiveDone : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.ArchiveDone");
  export const Reactivate : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.Reactivate");
  export const Delete : Operations.DeleteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.Delete");
  export const DeleteWithAlternative : Operations.DeleteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.DeleteWithAlternative");
  export const Move : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.Move");
  export const CreateTaskFromColumn : Operations.ConstructSymbol_From<TaskEntity, ColumnEntity> = registerSymbol("Operation", "TaskOperation.CreateTaskFromColumn");
  export const CreateTaskFromTask : Operations.ConstructSymbol_From<TaskEntity, TaskEntity> = registerSymbol("Operation", "TaskOperation.CreateTaskFromTask");
  export const ChangeAssignedTo : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.ChangeAssignedTo");
  export const ChangePriority : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.ChangePriority");
  export const MigrateToExistingProject : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.MigrateToExistingProject");
  export const MigrateToNewProject : Operations.ExecuteSymbol<TaskEntity> = registerSymbol("Operation", "TaskOperation.MigrateToNewProject");
}

export const TaskPriority = new EnumType<TaskPriority>("TaskPriority");
export type TaskPriority =
  "Lowest" |
  "Low" |
  "Medium" |
  "High" |
  "Highest";

export const TaskRelationshipEntity = new Type<TaskRelationshipEntity>("TaskRelationship");
export interface TaskRelationshipEntity extends Entities.Entity {
  Type: "TaskRelationship";
  fromTask: Entities.Lite<TaskEntity>;
  toTask: Entities.Lite<TaskEntity>;
  type: TaskRelationshipType;
}

export module TaskRelationshipOperation {
  export const Save : Operations.ExecuteSymbol<TaskRelationshipEntity> = registerSymbol("Operation", "TaskRelationshipOperation.Save");
  export const Delete : Operations.ExecuteSymbol<TaskRelationshipEntity> = registerSymbol("Operation", "TaskRelationshipOperation.Delete");
}

export const TaskRelationshipType = new EnumType<TaskRelationshipType>("TaskRelationshipType");
export type TaskRelationshipType =
  "Parent" |
  "Child" |
  "Next" |
  "Previous";

export const TaskState = new EnumType<TaskState>("TaskState");
export type TaskState =
  "Active" |
  "ArchivedDone" |
  "ArchivedDiscarded";

export const TaskTransitionEntity = new Type<TaskTransitionEntity>("TaskTransition");
export interface TaskTransitionEntity extends Entities.Entity {
  Type: "TaskTransition";
  creationDate: string /*DateTime*/;
  user: Entities.Lite<Authorization.UserEntity>;
  task: Entities.Lite<TaskEntity>;
  from: Entities.Lite<ColumnEntity> | null;
  fromPosition: number | null;
  to: Entities.Lite<ColumnEntity> | null;
  toPosition: number | null;
  notificationType: NotificationType;
}

export const TeamMemberEntity = new Type<TeamMemberEntity>("TeamMember");
export interface TeamMemberEntity extends Entities.Entity {
  Type: "TeamMember";
  team: LabelEntity;
  user: Entities.Lite<Authorization.UserEntity>;
}

export module TeamMemberOperation {
  export const Save : Operations.ExecuteSymbol<TeamMemberEntity> = registerSymbol("Operation", "TeamMemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<TeamMemberEntity> = registerSymbol("Operation", "TeamMemberOperation.Delete");
}

export const UserSyncMixin = new Type<UserSyncMixin>("UserSyncMixin");
export interface UserSyncMixin extends Entities.MixinEntity {
  Type: "UserSyncMixin";
  legacyIds: Entities.MList<string /*Guid*/>;
}

