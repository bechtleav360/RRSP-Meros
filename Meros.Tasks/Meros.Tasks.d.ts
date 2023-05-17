import { MessageKey, Type, EnumType } from '../../Framework/Signum/React/Reflection';
import * as Entities from '../../Framework/Signum/React/Signum.Entities';
import * as Operations from '../../Framework/Signum/React/Signum.Operations';
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import * as Rules from '../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules';
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files';
import * as Project from '../Meros.Project/Meros.Project';
import * as Eval from '../../Framework/Extensions/Signum.Eval/Signum.Eval';
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts';
import * as Processes from '../../Framework/Extensions/Signum.Processes/Signum.Processes';
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler';
export interface IDynamicTaskScript {
}
export declare const AccessTokenEntity: Type<AccessTokenEntity>;
export interface AccessTokenEntity extends Entities.Entity {
    Type: "AccessToken";
    accessTokenType: AccessTokenType;
    project: Entities.Lite<Project.ProjectEntity> | null;
    personalAccessToken: string;
    email: string | null;
}
export declare module AccessTokenOperation {
    const Save: Operations.ExecuteSymbol<AccessTokenEntity>;
    const Delete: Operations.DeleteSymbol<AccessTokenEntity>;
}
export declare const AccessTokenType: EnumType<AccessTokenType>;
export type AccessTokenType = "TFS" | "JIRA" | "Confluence";
export declare module Agile360Message {
    const WelcomeToAgile360: MessageKey;
    const A360SolutionToManageTheDevelopmentOfSoftware: MessageKey;
}
export declare module AttachmentAlert {
    const AttachmentCreated: Alerts.AlertTypeSymbol;
    const AttachmentDeleted: Alerts.AlertTypeSymbol;
}
export declare module AttachmentAlertMessage {
    const NewAttachmentTargetCreatedIn0: MessageKey;
    const AttachmentTarget0DeletedIn1: MessageKey;
}
export declare const AttachmentEntity: Type<AttachmentEntity>;
export interface AttachmentEntity extends Entities.Entity {
    Type: "Attachment";
    task: Entities.Lite<TaskEntity>;
    user: Entities.Lite<Authorization.UserEntity>;
    creationDate: string;
    comment: Entities.Lite<CommentEntity> | null;
    file: Files.FilePathEmbedded;
    type: AttachmentType;
    tfsLegacyId: string | null;
    jiraLegacyId: string | null;
}
export declare module AttachmentFileType {
    const Attachment: Files.FileTypeSymbol;
}
export declare module AttachmentOperation {
    const Save: Operations.ExecuteSymbol<AttachmentEntity>;
    const Delete: Operations.DeleteSymbol<AttachmentEntity>;
}
export declare const AttachmentType: EnumType<AttachmentType>;
export type AttachmentType = "File" | "Image" | "InlineImage";
export declare const BoardEntity: Type<BoardEntity>;
export interface BoardEntity extends Entities.Entity {
    Type: "Board";
    name: string;
    state: BoardState;
    project: Entities.Lite<Project.ProjectEntity>;
    tfsLegacyId: string | null;
    jiraLegacyId: string | null;
    columns: Entities.MList<Entities.Lite<ColumnEntity>>;
}
export declare const BoardFilterModel: Type<BoardFilterModel>;
export interface BoardFilterModel extends Entities.ModelEntity {
    Type: "BoardFilterModel";
    search: string | null;
    assignedTo: Entities.Lite<Authorization.UserEntity> | null;
    parentTask: Entities.Lite<TaskEntity> | null;
    parentTaskRoute: string | null;
    labels: Entities.MList<LabelEntity>;
}
export declare module BoardMessage {
    const NoBoardsMaybeThe0IsDiscardedOrYouAreNotMemberOFThe1: MessageKey;
    const CreateTaskWithMeAsOwner: MessageKey;
    const ThereAre0TasksArchivedAsDoneAnd1TaskArchivedAsDiscardedIn23: MessageKey;
    const MachingTheFilters: MessageKey;
    const ArchivedAfter0Days: MessageKey;
    const NoOne: MessageKey;
    const None: MessageKey;
    const ShowOnlyBillableTasks: MessageKey;
    const AllTasks: MessageKey;
    const BillableTasks: MessageKey;
    const NotBillableTasks: MessageKey;
}
export declare module BoardOperation {
    const Save: Operations.ExecuteSymbol<BoardEntity>;
    const Discard: Operations.ExecuteSymbol<BoardEntity>;
    const Reactivate: Operations.ExecuteSymbol<BoardEntity>;
    const CreateBoardFromProject: Operations.ConstructSymbol_From<BoardEntity, Project.ProjectEntity>;
    const Delete: Operations.DeleteSymbol<BoardEntity>;
    const ArchiveTasksAndDeleteAll: Operations.DeleteSymbol<BoardEntity>;
}
export declare const BoardState: EnumType<BoardState>;
export type BoardState = "Active" | "Discarded";
export declare const ColumnEntity: Type<ColumnEntity>;
export interface ColumnEntity extends Entities.Entity {
    Type: "Column";
    name: string;
    tfsLegacyId: string | null;
    jiraLegacyId: string | null;
    legacyWorkItemType: string | null;
    project: Entities.Lite<Project.ProjectEntity>;
    archiveTasksOlderThan: number | null;
    assignedToMandatory: boolean;
    automaticallyAssignTo: Entities.Lite<Authorization.UserEntity> | null;
}
export declare module ColumnOperation {
    const Save: Operations.ExecuteSymbol<ColumnEntity>;
    const ArchiveAllTasks: Operations.ExecuteSymbol<ColumnEntity>;
    const Delete: Operations.DeleteSymbol<ColumnEntity>;
}
export declare module CommentAlert {
    const CommentCreated: Alerts.AlertTypeSymbol;
    const CommentModified: Alerts.AlertTypeSymbol;
    const CommentDeleted: Alerts.AlertTypeSymbol;
}
export declare module CommentAlertMessage {
    const NewCommentTargetCreatedIn0: MessageKey;
    const CommentTargetModifiedIn0: MessageKey;
    const CommentTarget0DeletedIn1: MessageKey;
}
export declare const CommentEntity: Type<CommentEntity>;
export interface CommentEntity extends Entities.Entity, ITextWithImagesEntity {
    Type: "Comment";
    user: Entities.Lite<Authorization.UserEntity>;
    creationDate: string;
    task: Entities.Lite<TaskEntity>;
    legacyId: number | null;
    text: string;
}
export declare module CommentOperation {
    const Save: Operations.ExecuteSymbol<CommentEntity>;
    const Delete: Operations.DeleteSymbol<CommentEntity>;
}
export declare module DevelopmentProcess {
    const SyncProjects: Processes.ProcessAlgorithmSymbol;
    const ArchiveTasks: Processes.ProcessAlgorithmSymbol;
}
export declare module DevelopmentTask {
    const SyncProjects: Scheduler.SimpleTaskSymbol;
    const ArchiveTasks: Scheduler.SimpleTaskSymbol;
}
export declare const DueDateState: EnumType<DueDateState>;
export type DueDateState = "OnTime" | "Warning" | "Danger" | "Overdue";
export declare const DynamicTaskScriptEntity: Type<DynamicTaskScriptEntity>;
export interface DynamicTaskScriptEntity extends Entities.Entity {
    Type: "DynamicTaskScript";
    name: string;
    order: number;
    project: Entities.Lite<Project.ProjectEntity>;
    eval: DynamicTaskScriptEval;
}
export declare const DynamicTaskScriptEval: Type<DynamicTaskScriptEval>;
export interface DynamicTaskScriptEval extends Eval.EvalEmbedded<IDynamicTaskScript> {
    Type: "DynamicTaskScriptEval";
}
export declare module DynamicTaskScriptOperation {
    const Save: Operations.ExecuteSymbol<DynamicTaskScriptEntity>;
    const Delete: Operations.DeleteSymbol<DynamicTaskScriptEntity>;
}
export interface ITextWithImagesEntity extends Entities.Entity {
    textWithImages: string | null;
}
export declare const LabelEntity: Type<LabelEntity>;
export interface LabelEntity extends Entities.Entity {
    Type: "Label";
    name: string;
    tfsLegacyId: string | null;
    jiraLegacyId: string | null;
    color: string | null;
    project: Entities.Lite<Project.ProjectEntity>;
    type: LabelTypeEntity | null;
    state: LabelState;
    sprintStart: string | null;
    sprintEnd: string | null;
    forPlanning: boolean;
}
export declare const LabelKind: EnumType<LabelKind>;
export type LabelKind = "Team" | "Iteration" | "TaskType" | "Billable";
export declare const LabelLiteModel: Type<LabelLiteModel>;
export interface LabelLiteModel extends Entities.ModelEntity {
    Type: "LabelLiteModel";
    name: string;
    color: string | null;
    type: LabelTypeEntity | null;
}
export declare module LabelMessage {
    const SettingTheTypeGroupsLabelsTogetherInADropDownList: MessageKey;
    const WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration: MessageKey;
    const ControlsTheDropDownListsThatWillBeShownInATaskBoard: MessageKey;
}
export declare module LabelOperation {
    const Save: Operations.ExecuteSymbol<LabelEntity>;
    const Discard: Operations.ExecuteSymbol<LabelEntity>;
    const Reactivate: Operations.ExecuteSymbol<LabelEntity>;
    const DeleteWithAlternative: Operations.DeleteSymbol<LabelEntity>;
    const Delete: Operations.DeleteSymbol<LabelEntity>;
}
export declare const LabelState: EnumType<LabelState>;
export type LabelState = "Active" | "Discarded";
export declare const LabelTypeEntity: Type<LabelTypeEntity>;
export interface LabelTypeEntity extends Entities.Entity {
    Type: "LabelType";
    name: string;
    kind: LabelKind | null;
}
export declare module LabelTypeOperation {
    const Save: Operations.ExecuteSymbol<LabelTypeEntity>;
    const Delete: Operations.DeleteSymbol<LabelTypeEntity>;
}
export declare const NotificationType: EnumType<NotificationType>;
export type NotificationType = "Created" | "Modified" | "Moved" | "Commented" | "Attached" | "Done" | "Discarded" | "Unarchived";
export declare const ProjectSynchronizationType: EnumType<ProjectSynchronizationType>;
export type ProjectSynchronizationType = "TFS" | "JIRA";
export declare const ProjectWorkingMixin: Type<ProjectWorkingMixin>;
export interface ProjectWorkingMixin extends Entities.MixinEntity {
    Type: "ProjectWorkingMixin";
    projectPrefix: string;
    tfsLegacyId: string | null;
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
}
export declare module ProjectWorkingOperation {
    const Sync: Operations.ConstructSymbol_From<SynchronizationEntity, Project.ProjectEntity>;
}
export declare const SupervisedUserEntity: Type<SupervisedUserEntity>;
export interface SupervisedUserEntity extends Entities.Entity {
    Type: "SupervisedUser";
    supervisor: Entities.Lite<Authorization.UserEntity>;
    user: Entities.Lite<Authorization.UserEntity>;
}
export declare module SupervisedUserOperation {
    const Save: Operations.ExecuteSymbol<SupervisedUserEntity>;
    const Delete: Operations.DeleteSymbol<SupervisedUserEntity>;
}
export declare module SyncCondition {
    const FullSynchronization: Rules.TypeConditionSymbol;
}
export declare const SynchronizationEntity: Type<SynchronizationEntity>;
export interface SynchronizationEntity extends Entities.Entity {
    Type: "Synchronization";
    maxDate: string;
    transactionStart: string;
    project: Entities.Lite<Project.ProjectEntity>;
    numChanges: number | null;
}
export declare module SynchronizationMessage {
    const ApplicationConfigurationEntity: MessageKey;
}
export declare const SyncIntegrationEmbedded: Type<SyncIntegrationEmbedded>;
export interface SyncIntegrationEmbedded extends Entities.EmbeddedEntity {
    Type: "SyncIntegrationEmbedded";
    synchronizationType: ProjectSynchronizationType;
    url: string;
    projectName: string;
}
export declare module TaskAlert {
    const NewTaskCreatedForYou: Alerts.AlertTypeSymbol;
    const NewTaskAssignedToYou: Alerts.AlertTypeSymbol;
    const NoLongerAssignedToTask: Alerts.AlertTypeSymbol;
    const YourTaskHasBeenModified: Alerts.AlertTypeSymbol;
    const YourTaskHasBeenDeleted: Alerts.AlertTypeSymbol;
    const YourTaskHasBeenDeletedWithAlternative: Alerts.AlertTypeSymbol;
    const YourTaskHasBeenMoved: Alerts.AlertTypeSymbol;
    const YourTaskHasBeenDiscarded: Alerts.AlertTypeSymbol;
    const YourTaskHasBeenReactivated: Alerts.AlertTypeSymbol;
    const NewTaskCreated: Alerts.AlertTypeSymbol;
    const TaskAssignedToChanged: Alerts.AlertTypeSymbol;
    const TaskHasBeenModified: Alerts.AlertTypeSymbol;
    const TaskHasBeenDeleted: Alerts.AlertTypeSymbol;
    const TaskHasBeenDeletedWithAlternative: Alerts.AlertTypeSymbol;
    const TaskHasBeenMoved: Alerts.AlertTypeSymbol;
    const TaskHasBeenDiscarded: Alerts.AlertTypeSymbol;
    const TaskHasBeenReactivated: Alerts.AlertTypeSymbol;
    const YourTaskPriorityChanged: Alerts.AlertTypeSymbol;
    const TaskPriorityChanged: Alerts.AlertTypeSymbol;
}
export declare module TaskAlertMessage {
    const TargetHasBeenCreatedForYou: MessageKey;
    const YouHaveBeenAssignedToTarget: MessageKey;
    const YouAreNoLongerAssignedToTarget: MessageKey;
    const YourTaskTargetHasBeenModified: MessageKey;
    const YourTaskTarget0HasBeenDeleted: MessageKey;
    const YourTaskTarget0HasBeenDeletedWith1AsAlternative: MessageKey;
    const YourTaskTargetHasBeenMovedTo0: MessageKey;
    const YourTaskTargetHasBeenDiscarded: MessageKey;
    const YourTaskTargetHasBeenReactivated: MessageKey;
    const TargetHasBeenCreated: MessageKey;
    const TargetHasBeenAssignedTo0Was1: MessageKey;
    const TargetHasBeenModified: MessageKey;
    const Target0HasBeenDeleted: MessageKey;
    const Target0HasBeenDeletedWith1AsAlternative: MessageKey;
    const TargetHasBeenMovedTo0: MessageKey;
    const TargetHasBeenDiscarded: MessageKey;
    const TargetHasBeenReactivated: MessageKey;
    const ThePriorityOfTargetHasChangedFrom0To1: MessageKey;
    const ThePriorityOfYourTaskTargetHasChangedFrom0To1: MessageKey;
}
export declare const TaskAssignedLogEntity: Type<TaskAssignedLogEntity>;
export interface TaskAssignedLogEntity extends Entities.Entity {
    Type: "TaskAssignedLog";
    startDate: string;
    endDate: string | null;
    assignedTo: Entities.Lite<Authorization.UserEntity>;
    task: Entities.Lite<TaskEntity>;
}
export declare const TaskConfigEmbedded: Type<TaskConfigEmbedded>;
export interface TaskConfigEmbedded extends Entities.EmbeddedEntity {
    Type: "TaskConfigEmbedded";
    minTaskNumber: number;
    tFSGitUrl: string | null;
    tFSAccessToken: string | null;
    cacheReposAndTeams: number;
}
export declare const TaskEntity: Type<TaskEntity>;
export interface TaskEntity extends Entities.Entity, ITextWithImagesEntity {
    Type: "Task";
    creationDate: string;
    createdBy: Entities.Lite<Authorization.UserEntity>;
    project: Entities.Lite<Project.ProjectEntity>;
    taskNumber: number;
    title: string;
    description: string | null;
    column: ColumnEntity | null;
    state: TaskState;
    archivedOn: string | null;
    order: number | null;
    dueDate: string | null;
    priority: TaskPriority | null;
    effort: number | null;
    labels: Entities.MList<LabelEntity>;
    assignedTo: Entities.Lite<Authorization.UserEntity> | null;
    fromTask: Entities.Lite<TaskEntity> | null;
    fromTaskRelationship: TaskRelationshipType | null;
    avoidConsecutiveWorkLimit: boolean;
    alwaysOnTop: boolean;
}
export declare module TaskMessage {
    const CreateTask: MessageKey;
    const Create: MessageKey;
    const Comment: MessageKey;
    const DropHere: MessageKey;
    const Uploading: MessageKey;
    const Relationships: MessageKey;
    const Column0ArchivesTasksAsDone: MessageKey;
    const Column0ArchivesTasksAsDiscarded: MessageKey;
    const ChildTasks: MessageKey;
    const ParentTask: MessageKey;
    const DescendantTasks: MessageKey;
    const AncestorTasks: MessageKey;
    const BilledTask: MessageKey;
    const Include0: MessageKey;
    const ProjectSplitSuccesfullyExecuted: MessageKey;
    const AllTheSelectedEntitiesHaveBeenSucesfullyMigrated: MessageKey;
    const DoYouWantToOpenTheTargetProject0: MessageKey;
    const Migrate: MessageKey;
    const AreYouSureYouWantoToArchiveAllTheTasksIn0: MessageKey;
    const OnlyApplicable: MessageKey;
    const OnlyActive: MessageKey;
    const ToStr: MessageKey;
    const ProjectForNewTask: MessageKey;
    const PleaseSelectTheProjectForTheNewTask: MessageKey;
    const OnlyFrom0: MessageKey;
    const TheWorkLogsBelongToDifferentTasks0: MessageKey;
    const Project0HasNoLabelsWithTypeBillable: MessageKey;
    const SelectNewBillableLabel: MessageKey;
    const PleaseSelectALabelForTask0: MessageKey;
    const ChangeTheLabelInTheLocalTask: MessageKey;
    const ChangeTheLabelInAzureDevOpsWotkItem: MessageKey;
    const RecalculateBillableForAllSelectedWorkLogs: MessageKey;
    const InheritedLabelsWithType: MessageKey;
    const AncestorsBillableLabels: MessageKey;
    const Change: MessageKey;
    const ThisRuleWillApplyToNewWorkLogs: MessageKey;
    const ThisRuleWillApplyToNewWorkLogsFrom01: MessageKey;
    const InheritedLabelsWithoutType: MessageKey;
}
export declare const TaskMoveOptionsModel: Type<TaskMoveOptionsModel>;
export interface TaskMoveOptionsModel extends Entities.ModelEntity {
    Type: "TaskMoveOptionsModel";
    column: Entities.Lite<ColumnEntity>;
    next: Entities.Lite<TaskEntity> | null;
    previous: Entities.Lite<TaskEntity> | null;
}
export declare const TaskMoveProjectOptionsModel: Type<TaskMoveProjectOptionsModel>;
export interface TaskMoveProjectOptionsModel extends Entities.ModelEntity {
    Type: "TaskMoveProjectOptionsModel";
    project: Entities.Lite<Project.ProjectEntity>;
}
export declare module TaskOperation {
    const Save: Operations.ExecuteSymbol<TaskEntity>;
    const ArchiveDiscard: Operations.ExecuteSymbol<TaskEntity>;
    const ArchiveDone: Operations.ExecuteSymbol<TaskEntity>;
    const Reactivate: Operations.ExecuteSymbol<TaskEntity>;
    const Delete: Operations.DeleteSymbol<TaskEntity>;
    const DeleteWithAlternative: Operations.DeleteSymbol<TaskEntity>;
    const Move: Operations.ExecuteSymbol<TaskEntity>;
    const CreateTaskFromColumn: Operations.ConstructSymbol_From<TaskEntity, ColumnEntity>;
    const CreateTaskFromTask: Operations.ConstructSymbol_From<TaskEntity, TaskEntity>;
    const ChangeAssignedTo: Operations.ExecuteSymbol<TaskEntity>;
    const ChangePriority: Operations.ExecuteSymbol<TaskEntity>;
    const MigrateToExistingProject: Operations.ExecuteSymbol<TaskEntity>;
    const MigrateToNewProject: Operations.ExecuteSymbol<TaskEntity>;
}
export declare const TaskPriority: EnumType<TaskPriority>;
export type TaskPriority = "Lowest" | "Low" | "Medium" | "High" | "Highest";
export declare const TaskRelationshipEntity: Type<TaskRelationshipEntity>;
export interface TaskRelationshipEntity extends Entities.Entity {
    Type: "TaskRelationship";
    fromTask: Entities.Lite<TaskEntity>;
    toTask: Entities.Lite<TaskEntity>;
    type: TaskRelationshipType;
}
export declare module TaskRelationshipOperation {
    const Save: Operations.ExecuteSymbol<TaskRelationshipEntity>;
    const Delete: Operations.ExecuteSymbol<TaskRelationshipEntity>;
}
export declare const TaskRelationshipType: EnumType<TaskRelationshipType>;
export type TaskRelationshipType = "Parent" | "Child" | "Next" | "Previous";
export declare const TaskState: EnumType<TaskState>;
export type TaskState = "Active" | "ArchivedDone" | "ArchivedDiscarded";
export declare const TaskTransitionEntity: Type<TaskTransitionEntity>;
export interface TaskTransitionEntity extends Entities.Entity {
    Type: "TaskTransition";
    creationDate: string;
    user: Entities.Lite<Authorization.UserEntity>;
    task: Entities.Lite<TaskEntity>;
    from: Entities.Lite<ColumnEntity> | null;
    fromPosition: number | null;
    to: Entities.Lite<ColumnEntity> | null;
    toPosition: number | null;
    notificationType: NotificationType;
}
export declare const TeamMemberEntity: Type<TeamMemberEntity>;
export interface TeamMemberEntity extends Entities.Entity {
    Type: "TeamMember";
    team: LabelEntity;
    user: Entities.Lite<Authorization.UserEntity>;
}
export declare module TeamMemberOperation {
    const Save: Operations.ExecuteSymbol<TeamMemberEntity>;
    const Delete: Operations.DeleteSymbol<TeamMemberEntity>;
}
export declare const UserSyncMixin: Type<UserSyncMixin>;
export interface UserSyncMixin extends Entities.MixinEntity {
    Type: "UserSyncMixin";
    legacyIds: Entities.MList<string>;
}
//# sourceMappingURL=Meros.Tasks.d.ts.map