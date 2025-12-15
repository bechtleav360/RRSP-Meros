//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Orders from '../Meros.Project/Orders/Meros.Project.Orders'
import * as Project from '../Meros.Project/Meros.Project'
import * as Documents from './Documents/Meros.WorkLogs.Documents'
import * as Tasks from '../Meros.Tasks/Meros.Tasks'
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'
import * as Processes from '../../Framework/Extensions/Signum.Processes/Signum.Processes'


export const BannedWordListEntity: Type<BannedWordListEntity> = new Type<BannedWordListEntity>("BannedWordList");
export interface BannedWordListEntity extends Entities.Entity {
  Type: "BannedWordList";
  listName: string;
  bannedWords: string;
  includeAllUserNames: boolean;
  exeptTheWords: string | null;
}

export namespace BannedWordListOperation {
  export const Save : Operations.ExecuteSymbol<BannedWordListEntity> = registerSymbol("Operation", "BannedWordListOperation.Save");
  export const Delete : Operations.DeleteSymbol<BannedWordListEntity> = registerSymbol("Operation", "BannedWordListOperation.Delete");
}

export const BillableChangeBehaviour: EnumType<BillableChangeBehaviour> = new EnumType<BillableChangeBehaviour>("BillableChangeBehaviour");
export type BillableChangeBehaviour =
  "Ask" |
  "ModifyEveryWorkLogs" |
  "ModifyOnlyOpenWorkLogs" |
  "ModifyWorkLogsNotAlreadyBilled" |
  "KeepWorkLogsUntouched";

export namespace BillableChangeMessage {
  export const TheTaskWas0ButNowIs1WhatDoYouWantToDo: MessageKey = new MessageKey("BillableChangeMessage", "TheTaskWas0ButNowIs1WhatDoYouWantToDo");
  export const None: MessageKey = new MessageKey("BillableChangeMessage", "None");
}

export const BillableDayModel: Type<BillableDayModel> = new Type<BillableDayModel>("BillableDayModel");
export interface BillableDayModel extends Entities.ModelEntity {
  Type: "BillableDayModel";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  orders: Entities.MList<Entities.Lite<Orders.OrderProjectEntity>>;
}

export const BillableDayRequestModel: Type<BillableDayRequestModel> = new Type<BillableDayRequestModel>("BillableDayRequestModel");
export interface BillableDayRequestModel extends Entities.ModelEntity {
  Type: "BillableDayRequestModel";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  order: Entities.Lite<Orders.OrderProjectEntity> | null;
}

export const BillableEmbedded: Type<BillableEmbedded> = new Type<BillableEmbedded>("BillableEmbedded");
export interface BillableEmbedded extends Entities.EmbeddedEntity {
  Type: "BillableEmbedded";
  order: Entities.Lite<Orders.OrderProjectEntity>;
  orderPosition: Entities.Lite<Orders.OrderPositionEntity>;
  timeCategory: Entities.Lite<Orders.OrderTimeCategoryEntity>;
  document: Entities.Lite<Documents.BillingDocumentEntity> | null;
}

export namespace BillingMessage {
  export const SomeBillableWorkLogsAreAlreadyConnectedToABillingDocument: MessageKey = new MessageKey("BillingMessage", "SomeBillableWorkLogsAreAlreadyConnectedToABillingDocument");
  export const CreateBillableWorkLog: MessageKey = new MessageKey("BillingMessage", "CreateBillableWorkLog");
  export const SumBillableWorkLogsDuration: MessageKey = new MessageKey("BillingMessage", "SumBillableWorkLogsDuration");
  export const SumBillableWorkLogsDurationDays: MessageKey = new MessageKey("BillingMessage", "SumBillableWorkLogsDurationDays");
  export const TotalCost: MessageKey = new MessageKey("BillingMessage", "TotalCost");
  export const UnableToCreateBillableWorkLogBecauseTheCommentWouldContainsBannedWords0: MessageKey = new MessageKey("BillingMessage", "UnableToCreateBillableWorkLogBecauseTheCommentWouldContainsBannedWords0");
  export const BillingName: MessageKey = new MessageKey("BillingMessage", "BillingName");
  export const SomeWorkLogsAreNotApproved: MessageKey = new MessageKey("BillingMessage", "SomeWorkLogsAreNotApproved");
  export const LastActionDate: MessageKey = new MessageKey("BillingMessage", "LastActionDate");
}

export namespace BillingQuery {
  export const LogsByUserAndDate: QueryKey = new QueryKey("BillingQuery", "LogsByUserAndDate");
}

export const CalendarModelEntiy: Type<CalendarModelEntiy> = new Type<CalendarModelEntiy>("CalendarModelEntiy");
export interface CalendarModelEntiy extends Entities.ModelEntity {
  Type: "CalendarModelEntiy";
  user: Entities.Lite<Authorization.UserEntity>;
  currentMonth: string /*DateOnly*/;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const DayLogWarning: EnumType<DayLogWarning> = new EnumType<DayLogWarning>("DayLogWarning");
export type DayLogWarning =
  "Overlapping" |
  "ExceedsConsecutiveTimeLimit" |
  "ExceedsCustomerLimitPerDay";

export const DomainRoleWorkLogMixin: Type<DomainRoleWorkLogMixin> = new Type<DomainRoleWorkLogMixin>("DomainRoleWorkLogMixin");
export interface DomainRoleWorkLogMixin extends Entities.MixinEntity {
  Type: "DomainRoleWorkLogMixin";
  workLogs: Project.AccessLevel;
}

export const DomainWorkLogMixin: Type<DomainWorkLogMixin> = new Type<DomainWorkLogMixin>("DomainWorkLogMixin");
export interface DomainWorkLogMixin extends Entities.MixinEntity {
  Type: "DomainWorkLogMixin";
  workLogCommentMandatory: boolean;
  shareWorkLogsBetweenMembers: boolean;
  alignNewWorklogsToSlotsOf15Mins: boolean;
  allowCreateWorkLogOnClosedTask: boolean;
}

export const OulookEventInfoEmbedded: Type<OulookEventInfoEmbedded> = new Type<OulookEventInfoEmbedded>("OulookEventInfoEmbedded");
export interface OulookEventInfoEmbedded extends Entities.EmbeddedEntity {
  Type: "OulookEventInfoEmbedded";
  eventID: string;
  eventSeriesMasterID: string | null;
  iCalUId: string | null;
  subject: string;
  webUrl: string;
}

export const SortTasksBy: EnumType<SortTasksBy> = new EnumType<SortTasksBy>("SortTasksBy");
export type SortTasksBy =
  "SortByMyLastWorkLogs" |
  "SortByMyLastTaskChanges";

export namespace SpecialResourceTask {
  export const ClearExpiredSpecialResource : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "SpecialResourceTask.ClearExpiredSpecialResource");
}

export const SyncWorkPlanModel: Type<SyncWorkPlanModel> = new Type<SyncWorkPlanModel>("SyncWorkPlanModel");
export interface SyncWorkPlanModel extends Entities.ModelEntity {
  Type: "SyncWorkPlanModel";
  task: Entities.Lite<Tasks.TaskEntity>;
  creationDate: string /*DateTime*/;
  minDate: string /*DateOnly*/;
}

export namespace TaskBudgetAlert {
  export const TaskBudgetWarning : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskBudgetAlert.TaskBudgetWarning");
  export const TaskBudgetExceedsLimit : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "TaskBudgetAlert.TaskBudgetExceedsLimit");
}

export const TaskBudgetEmbedded: Type<TaskBudgetEmbedded> = new Type<TaskBudgetEmbedded>("TaskBudgetEmbedded");
export interface TaskBudgetEmbedded extends Entities.EmbeddedEntity {
  Type: "TaskBudgetEmbedded";
  creator: Entities.Lite<Authorization.UserEntity>;
  hours: number;
  limitWorkLogsToBudget: boolean;
}

export namespace TaskBudgetMessage {
  export const _0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit: MessageKey = new MessageKey("TaskBudgetMessage", "_0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit");
  export const AssignedWorkLogsDuraitonIsMoreThanBudget: MessageKey = new MessageKey("TaskBudgetMessage", "AssignedWorkLogsDuraitonIsMoreThanBudget");
  export const Consumed0Of1TaskBudget2Rmaining: MessageKey = new MessageKey("TaskBudgetMessage", "Consumed0Of1TaskBudget2Rmaining");
  export const Consumed0HoursOf1HoursThatAssignedToTarget: MessageKey = new MessageKey("TaskBudgetMessage", "Consumed0HoursOf1HoursThatAssignedToTarget");
}

export const TaskWorkLogMixin: Type<TaskWorkLogMixin> = new Type<TaskWorkLogMixin>("TaskWorkLogMixin");
export interface TaskWorkLogMixin extends Entities.MixinEntity {
  Type: "TaskWorkLogMixin";
  budget: TaskBudgetEmbedded | null;
  onlyAllowedUsers: boolean;
  allowedUsers: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  selectWorkLogCommentFromList: boolean;
  avoidConsecutiveWorkLimit: boolean;
  alwaysOnTop: boolean;
  commentList: string | null;
}

export const TypicalDayEmbedded: Type<TypicalDayEmbedded> = new Type<TypicalDayEmbedded>("TypicalDayEmbedded");
export interface TypicalDayEmbedded extends Entities.EmbeddedEntity {
  Type: "TypicalDayEmbedded";
  startWorkTime: string /*TimeSpan*/;
  startLunchTime: string /*TimeSpan*/;
  endLunchTime: string /*TimeSpan*/;
  endWorkTime: string /*TimeSpan*/;
}

export const UserContractEntity: Type<UserContractEntity> = new Type<UserContractEntity>("UserContract");
export interface UserContractEntity extends Entities.Entity {
  Type: "UserContract";
  name: string;
  averageWorkDay: number;
}

export namespace UserContractOperation {
  export const Save : Operations.ExecuteSymbol<UserContractEntity> = registerSymbol("Operation", "UserContractOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserContractEntity> = registerSymbol("Operation", "UserContractOperation.Delete");
}

export const UserDayStateEntity: Type<UserDayStateEntity> = new Type<UserDayStateEntity>("UserDayState");
export interface UserDayStateEntity extends Entities.Entity {
  Type: "UserDayState";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  locked: boolean;
}

export namespace UserDayStateOperation {
  export const Save : Operations.ExecuteSymbol<UserDayStateEntity> = registerSymbol("Operation", "UserDayStateOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserDayStateEntity> = registerSymbol("Operation", "UserDayStateOperation.Delete");
}

export const UserWorkLogMixin: Type<UserWorkLogMixin> = new Type<UserWorkLogMixin>("UserWorkLogMixin");
export interface UserWorkLogMixin extends Entities.MixinEntity {
  Type: "UserWorkLogMixin";
  contract: Entities.Lite<UserContractEntity> | null;
  resourceNumber: number | null;
  specialResource: Entities.Lite<Documents.SpecialResourceEntity> | null;
  specialResourceEndDate: string /*DateOnly*/ | null;
  dLNName: string | null;
  typicalDay: TypicalDayEmbedded;
  yearlyGoal: number;
}

export const WorkDayModel: Type<WorkDayModel> = new Type<WorkDayModel>("WorkDayModel");
export interface WorkDayModel extends Entities.ModelEntity {
  Type: "WorkDayModel";
  showGitCommits: boolean;
  showEvents: boolean;
  showTeamsCalls: boolean;
  compareWithUser: Entities.Lite<Authorization.UserEntity> | null;
}

export namespace WorkDayModelMessage {
  export const Import: MessageKey = new MessageKey("WorkDayModelMessage", "Import");
}

export const WorkDayRequestModel: Type<WorkDayRequestModel> = new Type<WorkDayRequestModel>("WorkDayRequestModel");
export interface WorkDayRequestModel extends Entities.ModelEntity {
  Type: "WorkDayRequestModel";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
}

export const WorkLocation: EnumType<WorkLocation> = new EnumType<WorkLocation>("WorkLocation");
export type WorkLocation =
  "Home" |
  "Office" |
  "Customer";

export const WorkLocationLogEntity: Type<WorkLocationLogEntity> = new Type<WorkLocationLogEntity>("WorkLocationLog");
export interface WorkLocationLogEntity extends Entities.Entity {
  Type: "WorkLocationLog";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  lastChange: string /*DateTime*/;
  workLocation: WorkLocation;
}

export namespace WorkLocationLogMessage {
  export const WhereDoYouWorkToday: MessageKey = new MessageKey("WorkLocationLogMessage", "WhereDoYouWorkToday");
  export const WhereDidYouWork0: MessageKey = new MessageKey("WorkLocationLogMessage", "WhereDidYouWork0");
  export const WhereWillYouBeWorking0: MessageKey = new MessageKey("WorkLocationLogMessage", "WhereWillYouBeWorking0");
  export const WorkLocations: MessageKey = new MessageKey("WorkLocationLogMessage", "WorkLocations");
  export const AtTheOffice: MessageKey = new MessageKey("WorkLocationLogMessage", "AtTheOffice");
}

export namespace WorkLocationLogOperation {
  export const Save : Operations.ExecuteSymbol<WorkLocationLogEntity> = registerSymbol("Operation", "WorkLocationLogOperation.Save");
  export const Delete : Operations.DeleteSymbol<WorkLocationLogEntity> = registerSymbol("Operation", "WorkLocationLogOperation.Delete");
}

export namespace WorkLogAlert {
  export const WorkLogCreatedForYour : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogCreatedForYour");
  export const WorkLogModifiedForYour : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogModifiedForYour");
  export const WorkLogDeletedForYour : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogDeletedForYour");
  export const WorkLogRejected : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogRejected");
}

export namespace WorkLogAlertMessage {
  export const TargetHasBeenCreatedForYour: MessageKey = new MessageKey("WorkLogAlertMessage", "TargetHasBeenCreatedForYour");
  export const Target0HasBeenDeletedForYour: MessageKey = new MessageKey("WorkLogAlertMessage", "Target0HasBeenDeletedForYour");
  export const TargetHasBeenRejected: MessageKey = new MessageKey("WorkLogAlertMessage", "TargetHasBeenRejected");
}

export const WorkLogAssessmentModel: Type<WorkLogAssessmentModel> = new Type<WorkLogAssessmentModel>("WorkLogAssessmentModel");
export interface WorkLogAssessmentModel extends Entities.ModelEntity {
  Type: "WorkLogAssessmentModel";
  rejectComment: string;
}

export const WorkLogBillingType: EnumType<WorkLogBillingType> = new EnumType<WorkLogBillingType>("WorkLogBillingType");
export type WorkLogBillingType =
  "Billable" |
  "NotBillable";

export const WorkLogCustomerMixin: Type<WorkLogCustomerMixin> = new Type<WorkLogCustomerMixin>("WorkLogCustomerMixin");
export interface WorkLogCustomerMixin extends Entities.MixinEntity {
  Type: "WorkLogCustomerMixin";
  bannedWordsInComments: Entities.Lite<BannedWordListEntity> | null;
}

export const WorkLogEntity: Type<WorkLogEntity> = new Type<WorkLogEntity>("WorkLog");
export interface WorkLogEntity extends Entities.Entity {
  Type: "WorkLog";
  legacyId: string /*Guid*/ | null;
  creationDate: string /*DateTime*/;
  user: Entities.Lite<Authorization.UserEntity>;
  task: Entities.Lite<Tasks.TaskEntity>;
  date: string /*DateOnly*/;
  startTime: string /*TimeOnly*/;
  endTime: string /*TimeOnly*/;
  comment: string;
  commentOriginal: string | null;
  eventInfo: OulookEventInfoEmbedded | null;
  duration: number;
  durationMinutes: number;
  warning: DayLogWarning | null;
  align15Mins: boolean;
  billable: BillableEmbedded | null;
  state: WorkLogState;
  assessedBy: Entities.Lite<Authorization.UserEntity> | null;
  rejectComment: string | null;
  createdByAbsenceTime: boolean;
}

export namespace WorkLogMessage {
  export const OrderConsumption: MessageKey = new MessageKey("WorkLogMessage", "OrderConsumption");
  export const IsOverlapping: MessageKey = new MessageKey("WorkLogMessage", "IsOverlapping");
  export const IsNotBillable: MessageKey = new MessageKey("WorkLogMessage", "IsNotBillable");
  export const TheTask0IsNotBillableCheckLabelsOrProjectBillingRules: MessageKey = new MessageKey("WorkLogMessage", "TheTask0IsNotBillableCheckLabelsOrProjectBillingRules");
  export const NoteYouCanOpenTheWorkLogInModalByPressingCtrlClick: MessageKey = new MessageKey("WorkLogMessage", "NoteYouCanOpenTheWorkLogInModalByPressingCtrlClick");
  export const TheWorkLogsBelongToDifferentProjects: MessageKey = new MessageKey("WorkLogMessage", "TheWorkLogsBelongToDifferentProjects");
  export const Consumed0From12Remaining: MessageKey = new MessageKey("WorkLogMessage", "Consumed0From12Remaining");
  export const Consumed0: MessageKey = new MessageKey("WorkLogMessage", "Consumed0");
  export const OrderConsumed0Percent: MessageKey = new MessageKey("WorkLogMessage", "OrderConsumed0Percent");
  export const _0AndClone: MessageKey = new MessageKey("WorkLogMessage", "_0AndClone");
  export const MoreThanOneTaskAlreadyAssociatedToThisEvent: MessageKey = new MessageKey("WorkLogMessage", "MoreThanOneTaskAlreadyAssociatedToThisEvent");
  export const CommentIsMandatoryIn0: MessageKey = new MessageKey("WorkLogMessage", "CommentIsMandatoryIn0");
  export const WorkLogsRecursive: MessageKey = new MessageKey("WorkLogMessage", "WorkLogsRecursive");
  export const WorkedHours: MessageKey = new MessageKey("WorkLogMessage", "WorkedHours");
  export const WorkedHoursRecursive: MessageKey = new MessageKey("WorkLogMessage", "WorkedHoursRecursive");
  export const ChangingWorkLogOlderThan0IsNotAllowed: MessageKey = new MessageKey("WorkLogMessage", "ChangingWorkLogOlderThan0IsNotAllowed");
  export const ChangingWorkLogWithGeneratedBillingDocumentIsNotAllowed: MessageKey = new MessageKey("WorkLogMessage", "ChangingWorkLogWithGeneratedBillingDocumentIsNotAllowed");
  export const ChangingWorkLogWithGeneratedDelimitationDocumentIsNotAllowed: MessageKey = new MessageKey("WorkLogMessage", "ChangingWorkLogWithGeneratedDelimitationDocumentIsNotAllowed");
  export const _0ShouldBeAliginedBy15Mins: MessageKey = new MessageKey("WorkLogMessage", "_0ShouldBeAliginedBy15Mins");
  export const TranslateToGerman: MessageKey = new MessageKey("WorkLogMessage", "TranslateToGerman");
  export const Billable: MessageKey = new MessageKey("WorkLogMessage", "Billable");
  export const MicroMacro: MessageKey = new MessageKey("WorkLogMessage", "MicroMacro");
  export const NotBillable: MessageKey = new MessageKey("WorkLogMessage", "NotBillable");
  export const IBOF: MessageKey = new MessageKey("WorkLogMessage", "IBOF");
  export const Hours: MessageKey = new MessageKey("WorkLogMessage", "Hours");
  export const ProgressBar: MessageKey = new MessageKey("WorkLogMessage", "ProgressBar");
  export const DayIsLockedSoYouCanNotManipulateAnyWorkLog: MessageKey = new MessageKey("WorkLogMessage", "DayIsLockedSoYouCanNotManipulateAnyWorkLog");
  export const AlreadyApprovedByUser: MessageKey = new MessageKey("WorkLogMessage", "AlreadyApprovedByUser");
  export const AlreadyApproved: MessageKey = new MessageKey("WorkLogMessage", "AlreadyApproved");
  export const YouHaveNotBillingAccessInThisProject: MessageKey = new MessageKey("WorkLogMessage", "YouHaveNotBillingAccessInThisProject");
  export const ApprovementState: MessageKey = new MessageKey("WorkLogMessage", "ApprovementState");
  export const LockTheDay: MessageKey = new MessageKey("WorkLogMessage", "LockTheDay");
  export const UnlockTheDay: MessageKey = new MessageKey("WorkLogMessage", "UnlockTheDay");
  export const Locked: MessageKey = new MessageKey("WorkLogMessage", "Locked");
  export const DayIsLockedAndApproved: MessageKey = new MessageKey("WorkLogMessage", "DayIsLockedAndApproved");
  export const ProjectDoesNotAllowToCreateWorkLogOnClosedTask: MessageKey = new MessageKey("WorkLogMessage", "ProjectDoesNotAllowToCreateWorkLogOnClosedTask");
  export const OrderPositionBookableFromDoesntAllowToBookBefore0: MessageKey = new MessageKey("WorkLogMessage", "OrderPositionBookableFromDoesntAllowToBookBefore0");
  export const OrderPositionBookableToDoesntAllowToBookAfter0: MessageKey = new MessageKey("WorkLogMessage", "OrderPositionBookableToDoesntAllowToBookAfter0");
  export const WorkLogIsAssignedToBillableDocuments: MessageKey = new MessageKey("WorkLogMessage", "WorkLogIsAssignedToBillableDocuments");
  export const YouCanNotChangeAnApprovedWorkLog: MessageKey = new MessageKey("WorkLogMessage", "YouCanNotChangeAnApprovedWorkLog");
  export const OnlyAllowedUsersCanCreateWorkLogOnSelectedTask: MessageKey = new MessageKey("WorkLogMessage", "OnlyAllowedUsersCanCreateWorkLogOnSelectedTask");
  export const RejectedWorkLogs: MessageKey = new MessageKey("WorkLogMessage", "RejectedWorkLogs");
  export const TheFollowingWorkLogsAreRejectedPleaseEditThemAccorgingToTheRejectCause: MessageKey = new MessageKey("WorkLogMessage", "TheFollowingWorkLogsAreRejectedPleaseEditThemAccorgingToTheRejectCause");
  export const ItsNotPossibleToRecordWorkingHoursThatAreOlderThan2WeeksPleaseContactYourPrincipalOrPracticeLead: MessageKey = new MessageKey("WorkLogMessage", "ItsNotPossibleToRecordWorkingHoursThatAreOlderThan2WeeksPleaseContactYourPrincipalOrPracticeLead");
  export const YouHaveNotRecordedAnyWorkingHoursFor7DaysPleaseCatchUp: MessageKey = new MessageKey("WorkLogMessage", "YouHaveNotRecordedAnyWorkingHoursFor7DaysPleaseCatchUp");
  export const MissingWorkLogs: MessageKey = new MessageKey("WorkLogMessage", "MissingWorkLogs");
  export const WorkLogModuleIsOnlyEditableInProjectDomain: MessageKey = new MessageKey("WorkLogMessage", "WorkLogModuleIsOnlyEditableInProjectDomain");
  export const Previous: MessageKey = new MessageKey("WorkLogMessage", "Previous");
  export const Next: MessageKey = new MessageKey("WorkLogMessage", "Next");
}

export namespace WorkLogOperation {
  export const Save : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Save");
  export const Approve : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Approve");
  export const Reject : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Reject");
  export const CloneForUsers : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.CloneForUsers");
  export const CloneForDates : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.CloneForDates");
  export const RecalculateBillable : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.RecalculateBillable");
  export const SetOrderPosition : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.SetOrderPosition");
  export const SyncWorkPlans : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "WorkLogOperation.SyncWorkPlans");
  export const Delete : Operations.DeleteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Delete");
  export const SetBillableLabelAndRecalculate : Operations.ConstructSymbol_FromMany<Tasks.TaskEntity, WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.SetBillableLabelAndRecalculate");
}

export namespace WorklogPermission {
  export const ChangeOldWorkLogs : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.ChangeOldWorkLogs");
  export const AssessAllWorkLogs : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.AssessAllWorkLogs");
  export const UnlockApprovedDay : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.UnlockApprovedDay");
  export const EditLockedWorkLogs : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.EditLockedWorkLogs");
}

export const WorkLogReminderChangeEntity: Type<WorkLogReminderChangeEntity> = new Type<WorkLogReminderChangeEntity>("WorkLogReminderChange");
export interface WorkLogReminderChangeEntity extends Entities.Entity {
  Type: "WorkLogReminderChange";
  configuration: Entities.Lite<WorkLogReminderEntity>;
  previousStartDate: string /*DateOnly*/;
  newStartDate: string /*DateOnly*/;
  comment: string;
}

export namespace WorkLogReminderChangeOperation {
  export const Save : Operations.ExecuteSymbol<WorkLogReminderChangeEntity> = registerSymbol("Operation", "WorkLogReminderChangeOperation.Save");
  export const Delete : Operations.DeleteSymbol<WorkLogReminderChangeEntity> = registerSymbol("Operation", "WorkLogReminderChangeOperation.Delete");
}

export const WorkLogReminderEntity: Type<WorkLogReminderEntity> = new Type<WorkLogReminderEntity>("WorkLogReminder");
export interface WorkLogReminderEntity extends Entities.Entity {
  Type: "WorkLogReminder";
  user: Entities.Lite<Authorization.UserEntity>;
  reminderLevel: number;
  startDate: string /*DateOnly*/;
  minimumContractPercantage: number | null;
  checkDistance: number;
}

export namespace WorkLogReminderOperation {
  export const CreateWorkLogReminderFromUser : Operations.ConstructSymbol_From<WorkLogReminderEntity, Authorization.UserEntity> = registerSymbol("Operation", "WorkLogReminderOperation.CreateWorkLogReminderFromUser");
  export const Save : Operations.ExecuteSymbol<WorkLogReminderEntity> = registerSymbol("Operation", "WorkLogReminderOperation.Save");
  export const CheckWorkLogs : Operations.ExecuteSymbol<WorkLogReminderEntity> = registerSymbol("Operation", "WorkLogReminderOperation.CheckWorkLogs");
  export const Delete : Operations.DeleteSymbol<WorkLogReminderEntity> = registerSymbol("Operation", "WorkLogReminderOperation.Delete");
}

export namespace WorkLogReminderProcessAlgorithm {
  export const CheckWorkLogs : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "WorkLogReminderProcessAlgorithm.CheckWorkLogs");
}

export namespace WorkLogReminderTask {
  export const CheckWorkLogs : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "WorkLogReminderTask.CheckWorkLogs");
}

export const WorkLogState: EnumType<WorkLogState> = new EnumType<WorkLogState>("WorkLogState");
export type WorkLogState =
  "Draft" |
  "Approved" |
  "Rejected";

export namespace WorkLogUserOperation {
  export const CheckWorkLogs : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "WorkLogUserOperation.CheckWorkLogs");
}

