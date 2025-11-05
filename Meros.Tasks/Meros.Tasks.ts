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

export namespace AccessTokenTask {
  export const TFS : Project.AccessTokenTypeSymbol = registerSymbol("AccessTokenType", "AccessTokenTask.TFS");
  export const JIRA : Project.AccessTokenTypeSymbol = registerSymbol("AccessTokenType", "AccessTokenTask.JIRA");
  export const GitLab : Project.AccessTokenTypeSymbol = registerSymbol("AccessTokenType", "AccessTokenTask.GitLab");
}

export namespace AttachmentAlert {
  export const AttachmentCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AttachmentAlert.AttachmentCreated");
  export const AttachmentDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AttachmentAlert.AttachmentDeleted");
}

export namespace AttachmentAlertMessage {
  export const NewAttachmentTargetCreatedIn0: MessageKey = new MessageKey("AttachmentAlertMessage", "NewAttachmentTargetCreatedIn0");
  export const AttachmentTarget0DeletedIn1: MessageKey = new MessageKey("AttachmentAlertMessage", "AttachmentTarget0DeletedIn1");
}

export const AttachmentEntity: Type<AttachmentEntity> = new Type<AttachmentEntity>("Attachment");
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

export namespace AttachmentFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "AttachmentFileType.Attachment");
}

export namespace AttachmentOperation {
  export const Save : Operations.ExecuteSymbol<AttachmentEntity> = registerSymbol("Operation", "AttachmentOperation.Save");
  export const Delete : Operations.DeleteSymbol<AttachmentEntity> = registerSymbol("Operation", "AttachmentOperation.Delete");
}

export const AttachmentType: EnumType<AttachmentType> = new EnumType<AttachmentType>("AttachmentType");
export type AttachmentType =
  "File" |
  "Image" |
  "InlineImage";

export const BoardEntity: Type<BoardEntity> = new Type<BoardEntity>("Board");
export interface BoardEntity extends Entities.Entity {
  Type: "Board";
  name: string;
  state: BoardState;
  domain: Entities.Lite<Project.IDomainEntity>;
  tfsLegacyId: string /*Guid*/ | null;
  jiraLegacyId: string | null;
  columns: Entities.MList<Entities.Lite<ColumnEntity>>;
}

export const BoardFilterModel: Type<BoardFilterModel> = new Type<BoardFilterModel>("BoardFilterModel");
export interface BoardFilterModel extends Entities.ModelEntity {
  Type: "BoardFilterModel";
  search: string | null;
  assignedTo: Entities.Lite<Authorization.UserEntity> | null;
  parentTask: Entities.Lite<TaskEntity> | null;
  parentTaskRoute: string | null;
  labels: Entities.MList<LabelEntity>;
}

export namespace BoardMessage {
  export const NoBoardsMaybeThe0IsDiscardedOrYouAreNotMemberOFThe1: MessageKey = new MessageKey("BoardMessage", "NoBoardsMaybeThe0IsDiscardedOrYouAreNotMemberOFThe1");
  export const CreateTaskWithMeAsOwner: MessageKey = new MessageKey("BoardMessage", "CreateTaskWithMeAsOwner");
  export const ThereAre0TasksArchivedAsDoneAnd1TaskArchivedAsDiscardedIn23: MessageKey = new MessageKey("BoardMessage", "ThereAre0TasksArchivedAsDoneAnd1TaskArchivedAsDiscardedIn23");
  export const MachingTheFilters: MessageKey = new MessageKey("BoardMessage", "MachingTheFilters");
  export const ArchivedAfter0Days: MessageKey = new MessageKey("BoardMessage", "ArchivedAfter0Days");
  export const NoOne: MessageKey = new MessageKey("BoardMessage", "NoOne");
  export const None: MessageKey = new MessageKey("BoardMessage", "None");
  export const ShowOnlyBillableTasks: MessageKey = new MessageKey("BoardMessage", "ShowOnlyBillableTasks");
  export const AllTasks: MessageKey = new MessageKey("BoardMessage", "AllTasks");
  export const BillableTasks: MessageKey = new MessageKey("BoardMessage", "BillableTasks");
  export const NotBillableTasks: MessageKey = new MessageKey("BoardMessage", "NotBillableTasks");
  export const Close: MessageKey = new MessageKey("BoardMessage", "Close");
}

export namespace BoardOperation {
  export const Save : Operations.ExecuteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Save");
  export const Discard : Operations.ExecuteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Discard");
  export const Reactivate : Operations.ExecuteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Reactivate");
  export const CreateBoardFromProject : Operations.ConstructSymbol_From<BoardEntity, Project.IDomainEntity> = registerSymbol("Operation", "BoardOperation.CreateBoardFromProject");
  export const Delete : Operations.DeleteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.Delete");
  export const ArchiveTasksAndDeleteAll : Operations.DeleteSymbol<BoardEntity> = registerSymbol("Operation", "BoardOperation.ArchiveTasksAndDeleteAll");
}

export const BoardState: EnumType<BoardState> = new EnumType<BoardState>("BoardState");
export type BoardState =
  "Active" |
  "Discarded";

export const ColumnEntity: Type<ColumnEntity> = new Type<ColumnEntity>("Column");
export interface ColumnEntity extends Entities.Entity {
  Type: "Column";
  name: string;
  tfsLegacyId: string /*Guid*/ | null;
  jiraLegacyId: string | null;
  legacyWorkItemType: string | null;
  domain: Entities.Lite<Project.IDomainEntity>;
  archiveTasksOlderThan: number | null;
  assignedToMandatory: boolean;
  automaticallyAssignTo: Entities.Lite<Authorization.UserEntity> | null;
}

export namespace ColumnOperation {
  export const Save : Operations.ExecuteSymbol<ColumnEntity> = registerSymbol("Operation", "ColumnOperation.Save");
  export const ArchiveAllTasks : Operations.ExecuteSymbol<ColumnEntity> = registerSymbol("Operation", "ColumnOperation.ArchiveAllTasks");
  export const Delete : Operations.DeleteSymbol<ColumnEntity> = registerSymbol("Operation", "ColumnOperation.Delete");
}

export namespace CommentAlert {
  export const CommentCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "CommentAlert.CommentCreated");
  export const CommentModified : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "CommentAlert.CommentModified");
  export const CommentDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "CommentAlert.CommentDeleted");
}

export namespace CommentAlertMessage {
  export const NewCommentTargetCreatedIn0: MessageKey = new MessageKey("CommentAlertMessage", "NewCommentTargetCreatedIn0");
  export const CommentTargetModifiedIn0: MessageKey = new MessageKey("CommentAlertMessage", "CommentTargetModifiedIn0");
  export const CommentTarget0DeletedIn1: MessageKey = new MessageKey("CommentAlertMessage", "CommentTarget0DeletedIn1");
}

export const CommentEntity: Type<CommentEntity> = new Type<CommentEntity>("Comment");
export interface CommentEntity extends Entities.Entity, ITextWithImagesEntity {
  Type: "Comment";
  user: Entities.Lite<Authorization.UserEntity>;
  creationDate: string /*DateTime*/;
  task: Entities.Lite<TaskEntity>;
  legacyId: number | null;
  text: string;
}

export namespace CommentOperation {
  export const Save : Operations.ExecuteSymbol<CommentEntity> = registerSymbol("Operation", "CommentOperation.Save");
  export const Delete : Operations.DeleteSymbol<CommentEntity> = registerSymbol("Operation", "CommentOperation.Delete");
}

export namespace DevelopmentProcess {
  export const SyncProjects : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "DevelopmentProcess.SyncProjects");
  export const ArchiveTasks : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "DevelopmentProcess.ArchiveTasks");
}

export namespace DevelopmentTask {
  export const SyncProjects : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "DevelopmentTask.SyncProjects");
  export const ArchiveTasks : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "DevelopmentTask.ArchiveTasks");
}

export const DomainRoleTaskMixin: Type<DomainRoleTaskMixin> = new Type<DomainRoleTaskMixin>("DomainRoleTaskMixin");
export interface DomainRoleTaskMixin extends Entities.MixinEntity {
  Type: "DomainRoleTaskMixin";
  tasks: Project.AccessLevel;
}

export const DomainTaskMixin: Type<DomainTaskMixin> = new Type<DomainTaskMixin>("DomainTaskMixin");
export interface DomainTaskMixin extends Entities.MixinEntity {
  Type: "DomainTaskMixin";
  prefix: string;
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

export const DueDateState: EnumType<DueDateState> = new EnumType<DueDateState>("DueDateState");
export type DueDateState =
  "OnTime" |
  "Warning" |
  "Danger" |
  "Overdue";

export const DynamicTaskScriptEntity: Type<DynamicTaskScriptEntity> = new Type<DynamicTaskScriptEntity>("DynamicTaskScript");
export interface DynamicTaskScriptEntity extends Entities.Entity {
  Type: "DynamicTaskScript";
  name: string;
  order: number;
  domain: Entities.Lite<Project.IDomainEntity>;
  eval: DynamicTaskScriptEval;
}

export const DynamicTaskScriptEval: Type<DynamicTaskScriptEval> = new Type<DynamicTaskScriptEval>("DynamicTaskScriptEval");
export interface DynamicTaskScriptEval extends Eval.EvalEmbedded<IDynamicTaskScript> {
  Type: "DynamicTaskScriptEval";
}

export namespace DynamicTaskScriptOperation {
  export const Save : Operations.ExecuteSymbol<DynamicTaskScriptEntity> = registerSymbol("Operation", "DynamicTaskScriptOperation.Save");
  export const Delete : Operations.DeleteSymbol<DynamicTaskScriptEntity> = registerSymbol("Operation", "DynamicTaskScriptOperation.Delete");
}

export interface ITextWithImagesEntity extends Entities.Entity {
  textWithImages: string | null;
}

export const LabelEntity: Type<LabelEntity> = new Type<LabelEntity>("Label");
export interface LabelEntity extends Entities.Entity {
  Type: "Label";
  name: string;
  tfsLegacyId: string /*Guid*/ | null;
  jiraLegacyId: string | null;
  color: string | null;
  domain: Entities.Lite<Project.IDomainEntity>;
  type: LabelTypeEntity | null;
  state: LabelState;
  sprintStart: string /*DateOnly*/ | null;
  sprintEnd: string /*DateOnly*/ | null;
  forPlanning: boolean;
}

export const LabelKind: EnumType<LabelKind> = new EnumType<LabelKind>("LabelKind");
export type LabelKind =
  "Team" |
  "Iteration" |
  "TaskType" |
  "Billable";

export const LabelLiteModel: Type<LabelLiteModel> = new Type<LabelLiteModel>("LabelLiteModel");
export interface LabelLiteModel extends Entities.ModelEntity {
  Type: "LabelLiteModel";
  name: string;
  color: string | null;
  type: LabelTypeEntity | null;
}

export namespace LabelMessage {
  export const SettingTheTypeGroupsLabelsTogetherInADropDownList: MessageKey = new MessageKey("LabelMessage", "SettingTheTypeGroupsLabelsTogetherInADropDownList");
  export const WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration: MessageKey = new MessageKey("LabelMessage", "WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration");
  export const ControlsTheDropDownListsThatWillBeShownInATaskBoard: MessageKey = new MessageKey("LabelMessage", "ControlsTheDropDownListsThatWillBeShownInATaskBoard");
}

export namespace LabelOperation {
  export const Save : Operations.ExecuteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Save");
  export const Discard : Operations.ExecuteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Discard");
  export const Reactivate : Operations.ExecuteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Reactivate");
  export const DeleteWithAlternative : Operations.DeleteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.DeleteWithAlternative");
  export const Delete : Operations.DeleteSymbol<LabelEntity> = registerSymbol("Operation", "LabelOperation.Delete");
}

export const LabelState: EnumType<LabelState> = new EnumType<LabelState>("LabelState");
export type LabelState =
  "Active" |
  "Discarded";

export const LabelTypeEntity: Type<LabelTypeEntity> = new Type<LabelTypeEntity>("LabelType");
export interface LabelTypeEntity extends Entities.Entity {
  Type: "LabelType";
  name: string;
  kind: LabelKind | null;
}

export namespace LabelTypeOperation {
  export const Save : Operations.ExecuteSymbol<LabelTypeEntity> = registerSymbol("Operation", "LabelTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<LabelTypeEntity> = registerSymbol("Operation", "LabelTypeOperation.Delete");
}

export const NotificationType: EnumType<NotificationType> = new EnumType<NotificationType>("NotificationType");
export type NotificationType =
  "Created" |
  "Modified" |
  "Moved" |
  "Commented" |
  "Attached" |
  "Done" |
  "Discarded" |
  "Unarchived";

export const ProjectSynchronizationType: EnumType<ProjectSynchronizationType> = new EnumType<ProjectSynchronizationType>("ProjectSynchronizationType");
export type ProjectSynchronizationType =
  "TFS" |
  "JIRA" |
  "GITLAB";

export namespace ProjectWorkingOperation {
  export const Sync : Operations.ConstructSymbol_From<SynchronizationEntity, Project.ProjectEntity> = registerSymbol("Operation", "ProjectWorkingOperation.Sync");
}

export const SupervisedUserEntity: Type<SupervisedUserEntity> = new Type<SupervisedUserEntity>("SupervisedUser");
export interface SupervisedUserEntity extends Entities.Entity {
  Type: "SupervisedUser";
  supervisor: Entities.Lite<Authorization.UserEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
}

export namespace SupervisedUserOperation {
  export const Save : Operations.ExecuteSymbol<SupervisedUserEntity> = registerSymbol("Operation", "SupervisedUserOperation.Save");
  export const Delete : Operations.DeleteSymbol<SupervisedUserEntity> = registerSymbol("Operation", "SupervisedUserOperation.Delete");
}

export namespace SyncCondition {
  export const FullSynchronization : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "SyncCondition.FullSynchronization");
}

export const SynchronizationEntity: Type<SynchronizationEntity> = new Type<SynchronizationEntity>("Synchronization");
export interface SynchronizationEntity extends Entities.Entity {
  Type: "Synchronization";
  maxDate: string /*DateOnly*/;
  transactionStart: string /*DateTime*/;
  project: Entities.Lite<Project.ProjectEntity>;
  numChanges: number | null;
}

export namespace SynchronizationMessage {
  export const ApplicationConfigurationEntity: MessageKey = new MessageKey("SynchronizationMessage", "ApplicationConfigurationEntity");
}

export const SyncIntegrationEmbedded: Type<SyncIntegrationEmbedded> = new Type<SyncIntegrationEmbedded>("SyncIntegrationEmbedded");
export interface SyncIntegrationEmbedded extends Entities.EmbeddedEntity {
  Type: "SyncIntegrationEmbedded";
  synchronizationType: ProjectSynchronizationType;
  url: string;
  projectName: string;
  domain: string | null;
  groupId: number | null;
  epicInternalId: number | null;
}

export namespace TaskAlert {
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

export namespace TaskAlertMessage {
  export const TargetHasBeenCreatedForYou: MessageKey = new MessageKey("TaskAlertMessage", "TargetHasBeenCreatedForYou");
  export const YouHaveBeenAssignedToTarget: MessageKey = new MessageKey("TaskAlertMessage", "YouHaveBeenAssignedToTarget");
  export const YouAreNoLongerAssignedToTarget: MessageKey = new MessageKey("TaskAlertMessage", "YouAreNoLongerAssignedToTarget");
  export const YourTaskTargetHasBeenModified: MessageKey = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenModified");
  export const YourTaskTarget0HasBeenDeleted: MessageKey = new MessageKey("TaskAlertMessage", "YourTaskTarget0HasBeenDeleted");
  export const YourTaskTarget0HasBeenDeletedWith1AsAlternative: MessageKey = new MessageKey("TaskAlertMessage", "YourTaskTarget0HasBeenDeletedWith1AsAlternative");
  export const YourTaskTargetHasBeenMovedTo0: MessageKey = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenMovedTo0");
  export const YourTaskTargetHasBeenDiscarded: MessageKey = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenDiscarded");
  export const YourTaskTargetHasBeenReactivated: MessageKey = new MessageKey("TaskAlertMessage", "YourTaskTargetHasBeenReactivated");
  export const TargetHasBeenCreated: MessageKey = new MessageKey("TaskAlertMessage", "TargetHasBeenCreated");
  export const TargetHasBeenAssignedTo0Was1: MessageKey = new MessageKey("TaskAlertMessage", "TargetHasBeenAssignedTo0Was1");
  export const TargetHasBeenModified: MessageKey = new MessageKey("TaskAlertMessage", "TargetHasBeenModified");
  export const Target0HasBeenDeleted: MessageKey = new MessageKey("TaskAlertMessage", "Target0HasBeenDeleted");
  export const Target0HasBeenDeletedWith1AsAlternative: MessageKey = new MessageKey("TaskAlertMessage", "Target0HasBeenDeletedWith1AsAlternative");
  export const TargetHasBeenMovedTo0: MessageKey = new MessageKey("TaskAlertMessage", "TargetHasBeenMovedTo0");
  export const TargetHasBeenDiscarded: MessageKey = new MessageKey("TaskAlertMessage", "TargetHasBeenDiscarded");
  export const TargetHasBeenReactivated: MessageKey = new MessageKey("TaskAlertMessage", "TargetHasBeenReactivated");
  export const ThePriorityOfTargetHasChangedFrom0To1: MessageKey = new MessageKey("TaskAlertMessage", "ThePriorityOfTargetHasChangedFrom0To1");
  export const ThePriorityOfYourTaskTargetHasChangedFrom0To1: MessageKey = new MessageKey("TaskAlertMessage", "ThePriorityOfYourTaskTargetHasChangedFrom0To1");
  export const Consumed0HoursOf1HoursThatAssignedToTarget: MessageKey = new MessageKey("TaskAlertMessage", "Consumed0HoursOf1HoursThatAssignedToTarget");
  export const _0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit: MessageKey = new MessageKey("TaskAlertMessage", "_0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit");
}

export const TaskAssignedLogEntity: Type<TaskAssignedLogEntity> = new Type<TaskAssignedLogEntity>("TaskAssignedLog");
export interface TaskAssignedLogEntity extends Entities.Entity {
  Type: "TaskAssignedLog";
  startDate: string /*DateTime*/;
  endDate: string /*DateTime*/ | null;
  assignedTo: Entities.Lite<Authorization.UserEntity>;
  task: Entities.Lite<TaskEntity>;
}

export const TaskBudgetEmbedded: Type<TaskBudgetEmbedded> = new Type<TaskBudgetEmbedded>("TaskBudgetEmbedded");
export interface TaskBudgetEmbedded extends Entities.EmbeddedEntity {
  Type: "TaskBudgetEmbedded";
  creator: Entities.Lite<Authorization.UserEntity>;
  hours: number;
  limitWorkLogsToBudget: boolean;
}

export const TaskConfigEmbedded: Type<TaskConfigEmbedded> = new Type<TaskConfigEmbedded>("TaskConfigEmbedded");
export interface TaskConfigEmbedded extends Entities.EmbeddedEntity {
  Type: "TaskConfigEmbedded";
  minTaskNumber: number;
  tFSGitUrl: string | null;
  tFSAccessToken: string | null;
  cacheReposAndTeams: number;
}

export const TaskEntity: Type<TaskEntity> = new Type<TaskEntity>("Task");
export interface TaskEntity extends Entities.Entity, ITextWithImagesEntity {
  Type: "Task";
  creationDate: string /*DateTime*/;
  createdBy: Entities.Lite<Authorization.UserEntity>;
  domain: Entities.Lite<Project.IDomainEntity>;
  taskNumber: number;
  title: string;
  description: string | null;
  column: ColumnEntity | null;
  state: TaskState;
  archivedOn: string /*DateTime*/ | null;
  order: number | null;
  disableOrderIndex: boolean;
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
  onlyAllowedUsers: boolean;
  allowedUsers: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export namespace TaskMessage {
  export const CreateTask: MessageKey = new MessageKey("TaskMessage", "CreateTask");
  export const Create: MessageKey = new MessageKey("TaskMessage", "Create");
  export const Comment: MessageKey = new MessageKey("TaskMessage", "Comment");
  export const DropHere: MessageKey = new MessageKey("TaskMessage", "DropHere");
  export const Uploading: MessageKey = new MessageKey("TaskMessage", "Uploading");
  export const Relationships: MessageKey = new MessageKey("TaskMessage", "Relationships");
  export const Column0ArchivesTasksAsDone: MessageKey = new MessageKey("TaskMessage", "Column0ArchivesTasksAsDone");
  export const Column0ArchivesTasksAsDiscarded: MessageKey = new MessageKey("TaskMessage", "Column0ArchivesTasksAsDiscarded");
  export const ChildTasks: MessageKey = new MessageKey("TaskMessage", "ChildTasks");
  export const ParentTask: MessageKey = new MessageKey("TaskMessage", "ParentTask");
  export const DescendantTasks: MessageKey = new MessageKey("TaskMessage", "DescendantTasks");
  export const AncestorTasks: MessageKey = new MessageKey("TaskMessage", "AncestorTasks");
  export const BilledTask: MessageKey = new MessageKey("TaskMessage", "BilledTask");
  export const Include0: MessageKey = new MessageKey("TaskMessage", "Include0");
  export const Migrate: MessageKey = new MessageKey("TaskMessage", "Migrate");
  export const AreYouSureYouWantoToArchiveAllTheTasksIn0: MessageKey = new MessageKey("TaskMessage", "AreYouSureYouWantoToArchiveAllTheTasksIn0");
  export const OnlyApplicable: MessageKey = new MessageKey("TaskMessage", "OnlyApplicable");
  export const OnlyActive: MessageKey = new MessageKey("TaskMessage", "OnlyActive");
  export const ToStr: MessageKey = new MessageKey("TaskMessage", "ToStr");
  export const ProjectForNewTask: MessageKey = new MessageKey("TaskMessage", "ProjectForNewTask");
  export const PleaseSelectTheProjectForTheNewTask: MessageKey = new MessageKey("TaskMessage", "PleaseSelectTheProjectForTheNewTask");
  export const OnlyFrom0: MessageKey = new MessageKey("TaskMessage", "OnlyFrom0");
  export const TheWorkLogsBelongToDifferentTasks0: MessageKey = new MessageKey("TaskMessage", "TheWorkLogsBelongToDifferentTasks0");
  export const Project0HasNoLabelsWithTypeBillable: MessageKey = new MessageKey("TaskMessage", "Project0HasNoLabelsWithTypeBillable");
  export const SelectNewBillableLabel: MessageKey = new MessageKey("TaskMessage", "SelectNewBillableLabel");
  export const PleaseSelectALabelForTask0: MessageKey = new MessageKey("TaskMessage", "PleaseSelectALabelForTask0");
  export const ChangeTheLabelInTheLocalTask: MessageKey = new MessageKey("TaskMessage", "ChangeTheLabelInTheLocalTask");
  export const ChangeTheLabelInAzureDevOpsWotkItem: MessageKey = new MessageKey("TaskMessage", "ChangeTheLabelInAzureDevOpsWotkItem");
  export const RecalculateBillableForAllSelectedWorkLogs: MessageKey = new MessageKey("TaskMessage", "RecalculateBillableForAllSelectedWorkLogs");
  export const InheritedLabelsWithType: MessageKey = new MessageKey("TaskMessage", "InheritedLabelsWithType");
  export const AncestorsBillableLabels: MessageKey = new MessageKey("TaskMessage", "AncestorsBillableLabels");
  export const Change: MessageKey = new MessageKey("TaskMessage", "Change");
  export const ThisRuleWillApplyToNewWorkLogs: MessageKey = new MessageKey("TaskMessage", "ThisRuleWillApplyToNewWorkLogs");
  export const ThisRuleWillApplyToNewWorkLogsFrom01: MessageKey = new MessageKey("TaskMessage", "ThisRuleWillApplyToNewWorkLogsFrom01");
  export const InheritedLabelsWithoutType: MessageKey = new MessageKey("TaskMessage", "InheritedLabelsWithoutType");
  export const AssignedWorkLogsDuraitonIsMoreThanBudget: MessageKey = new MessageKey("TaskMessage", "AssignedWorkLogsDuraitonIsMoreThanBudget");
  export const Consumed0Of1TaskBudget2Rmaining: MessageKey = new MessageKey("TaskMessage", "Consumed0Of1TaskBudget2Rmaining");
  export const MoveTo: MessageKey = new MessageKey("TaskMessage", "MoveTo");
  export const Label: MessageKey = new MessageKey("TaskMessage", "Label");
  export const InheritedLabel: MessageKey = new MessageKey("TaskMessage", "InheritedLabel");
  export const TasksModuleIsOnlyEditableInProjectDomain: MessageKey = new MessageKey("TaskMessage", "TasksModuleIsOnlyEditableInProjectDomain");
  export const Synchronizing0WithTFS: MessageKey = new MessageKey("TaskMessage", "Synchronizing0WithTFS");
  export const LabelInUse: MessageKey = new MessageKey("TaskMessage", "LabelInUse");
  export const ThisLabelIsUsedIn0Tasks: MessageKey = new MessageKey("TaskMessage", "ThisLabelIsUsedIn0Tasks");
  export const DoYouStillWantToRemoveTheLabel: MessageKey = new MessageKey("TaskMessage", "DoYouStillWantToRemoveTheLabel");
}

export const TaskMoveOptionsModel: Type<TaskMoveOptionsModel> = new Type<TaskMoveOptionsModel>("TaskMoveOptionsModel");
export interface TaskMoveOptionsModel extends Entities.ModelEntity {
  Type: "TaskMoveOptionsModel";
  column: Entities.Lite<ColumnEntity>;
  next: Entities.Lite<TaskEntity> | null;
  previous: Entities.Lite<TaskEntity> | null;
  setAsLastTask: boolean;
}

export const TaskMoveProjectOptionsModel: Type<TaskMoveProjectOptionsModel> = new Type<TaskMoveProjectOptionsModel>("TaskMoveProjectOptionsModel");
export interface TaskMoveProjectOptionsModel extends Entities.ModelEntity {
  Type: "TaskMoveProjectOptionsModel";
  project: Entities.Lite<Project.ProjectEntity>;
}

export namespace TaskOperation {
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
}

export const TaskPriority: EnumType<TaskPriority> = new EnumType<TaskPriority>("TaskPriority");
export type TaskPriority =
  "Lowest" |
  "Low" |
  "Medium" |
  "High" |
  "Highest";

export const TaskRelationshipEntity: Type<TaskRelationshipEntity> = new Type<TaskRelationshipEntity>("TaskRelationship");
export interface TaskRelationshipEntity extends Entities.Entity {
  Type: "TaskRelationship";
  fromTask: Entities.Lite<TaskEntity>;
  toTask: Entities.Lite<TaskEntity>;
  type: TaskRelationshipType;
}

export namespace TaskRelationshipOperation {
  export const Save : Operations.ExecuteSymbol<TaskRelationshipEntity> = registerSymbol("Operation", "TaskRelationshipOperation.Save");
  export const Delete : Operations.ExecuteSymbol<TaskRelationshipEntity> = registerSymbol("Operation", "TaskRelationshipOperation.Delete");
}

export const TaskRelationshipType: EnumType<TaskRelationshipType> = new EnumType<TaskRelationshipType>("TaskRelationshipType");
export type TaskRelationshipType =
  "Parent" |
  "Child" |
  "Next" |
  "Previous";

export const TaskState: EnumType<TaskState> = new EnumType<TaskState>("TaskState");
export type TaskState =
  "Active" |
  "ArchivedDone" |
  "ArchivedDiscarded";

export const TaskTransitionEntity: Type<TaskTransitionEntity> = new Type<TaskTransitionEntity>("TaskTransition");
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

export const TeamMemberEntity: Type<TeamMemberEntity> = new Type<TeamMemberEntity>("TeamMember");
export interface TeamMemberEntity extends Entities.Entity {
  Type: "TeamMember";
  team: LabelEntity;
  user: Entities.Lite<Authorization.UserEntity>;
}

export namespace TeamMemberOperation {
  export const Save : Operations.ExecuteSymbol<TeamMemberEntity> = registerSymbol("Operation", "TeamMemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<TeamMemberEntity> = registerSymbol("Operation", "TeamMemberOperation.Delete");
}

export const UserSyncMixin: Type<UserSyncMixin> = new Type<UserSyncMixin>("UserSyncMixin");
export interface UserSyncMixin extends Entities.MixinEntity {
  Type: "UserSyncMixin";
  legacyIds: Entities.MList<string /*Guid*/>;
}

