//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Orders from '../Meros.Project/Orders/Meros.Project.Orders'
import * as Documents from './Documents/Meros.WorkLogs.Documents'
import * as Tasks from '../Meros.Tasks/Meros.Tasks'
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'
import * as Processes from '../../Framework/Extensions/Signum.Processes/Signum.Processes'


export const BannedWordListEntity = new Type<BannedWordListEntity>("BannedWordList");
export interface BannedWordListEntity extends Entities.Entity {
  Type: "BannedWordList";
  listName: string;
  bannedWords: string;
  includeAllUserNames: boolean;
  exeptTheWords: string | null;
}

export module BannedWordListOperation {
  export const Save : Operations.ExecuteSymbol<BannedWordListEntity> = registerSymbol("Operation", "BannedWordListOperation.Save");
  export const Delete : Operations.DeleteSymbol<BannedWordListEntity> = registerSymbol("Operation", "BannedWordListOperation.Delete");
}

export const BillableChangeBehaviour = new EnumType<BillableChangeBehaviour>("BillableChangeBehaviour");
export type BillableChangeBehaviour =
  "Ask" |
  "ModifyEveryWorkLogs" |
  "ModifyOnlyOpenWorkLogs" |
  "ModifyWorkLogsNotAlreadyBilled" |
  "KeepWorkLogsUntouched";

export module BillableChangeMessage {
  export const TheTaskWas0ButNowIs1WhatDoYouWantToDo = new MessageKey("BillableChangeMessage", "TheTaskWas0ButNowIs1WhatDoYouWantToDo");
  export const None = new MessageKey("BillableChangeMessage", "None");
}

export const BillableDayModel = new Type<BillableDayModel>("BillableDayModel");
export interface BillableDayModel extends Entities.ModelEntity {
  Type: "BillableDayModel";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  orders: Entities.MList<Entities.Lite<Orders.OrderEntity>>;
}

export const BillableDayRequestModel = new Type<BillableDayRequestModel>("BillableDayRequestModel");
export interface BillableDayRequestModel extends Entities.ModelEntity {
  Type: "BillableDayRequestModel";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  order: Entities.Lite<Orders.OrderEntity> | null;
}

export const BillableEmbedded = new Type<BillableEmbedded>("BillableEmbedded");
export interface BillableEmbedded extends Entities.EmbeddedEntity {
  Type: "BillableEmbedded";
  order: Entities.Lite<Orders.OrderEntity>;
  orderPosition: Entities.Lite<Orders.OrderPositionEntity>;
  timeCategory: Entities.Lite<Orders.OrderTimeCategoryEntity>;
  document: Entities.Lite<Documents.BillingDocumentEntity> | null;
  delimitationDocument: Entities.Lite<Documents.DelimitationDocumentEntity> | null;
}

export module BillingMessage {
  export const SomeBillableWorkLogsAreAlreadyConnectedToABillingDocument = new MessageKey("BillingMessage", "SomeBillableWorkLogsAreAlreadyConnectedToABillingDocument");
  export const CreateBillableWorkLog = new MessageKey("BillingMessage", "CreateBillableWorkLog");
  export const SumBillableWorkLogsDuration = new MessageKey("BillingMessage", "SumBillableWorkLogsDuration");
  export const SumBillableWorkLogsDurationDays = new MessageKey("BillingMessage", "SumBillableWorkLogsDurationDays");
  export const TotalCost = new MessageKey("BillingMessage", "TotalCost");
  export const UnableToCreateBillableWorkLogBecauseTheCommentWouldContainsBannedWords0 = new MessageKey("BillingMessage", "UnableToCreateBillableWorkLogBecauseTheCommentWouldContainsBannedWords0");
  export const BillingName = new MessageKey("BillingMessage", "BillingName");
  export const SomeWorkLogsAreNotApproved = new MessageKey("BillingMessage", "SomeWorkLogsAreNotApproved");
  export const LastActionDate = new MessageKey("BillingMessage", "LastActionDate");
}

export module BillingQuery {
  export const LogsByUserAndDate = new QueryKey("BillingQuery", "LogsByUserAndDate");
  export const BillableWorkLogDelimitation = new QueryKey("BillingQuery", "BillableWorkLogDelimitation");
}

export const CalendarModelEntiy = new Type<CalendarModelEntiy>("CalendarModelEntiy");
export interface CalendarModelEntiy extends Entities.ModelEntity {
  Type: "CalendarModelEntiy";
  user: Entities.Lite<Authorization.UserEntity>;
  currentMonth: string /*DateOnly*/;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const CustomerMixin = new Type<CustomerMixin>("CustomerMixin");
export interface CustomerMixin extends Entities.MixinEntity {
  Type: "CustomerMixin";
  bannedWordsInComments: Entities.Lite<BannedWordListEntity> | null;
}

export const DayLogWarning = new EnumType<DayLogWarning>("DayLogWarning");
export type DayLogWarning =
  "Overlapping" |
  "ExceedsConsecutiveTimeLimit" |
  "ExceedsCustomerLimitPerDay";

export const OulookEventInfoEmbedded = new Type<OulookEventInfoEmbedded>("OulookEventInfoEmbedded");
export interface OulookEventInfoEmbedded extends Entities.EmbeddedEntity {
  Type: "OulookEventInfoEmbedded";
  eventID: string;
  eventSeriesMasterID: string | null;
  iCalUId: string | null;
  subject: string;
  webUrl: string;
}

export const ProductionUnit = new EnumType<ProductionUnit>("ProductionUnit");
export type ProductionUnit =
  "OPS" |
  "DEV" |
  "BIZ";

export const SortTasksBy = new EnumType<SortTasksBy>("SortTasksBy");
export type SortTasksBy =
  "SortByMyLastWorkLogs" |
  "SortByMyLastTaskChanges";

export const SyncWorkPlanModel = new Type<SyncWorkPlanModel>("SyncWorkPlanModel");
export interface SyncWorkPlanModel extends Entities.ModelEntity {
  Type: "SyncWorkPlanModel";
  task: Entities.Lite<Tasks.TaskEntity>;
  creationDate: string /*DateTime*/;
  minDate: string /*DateOnly*/;
}

export const TypicalDayEmbedded = new Type<TypicalDayEmbedded>("TypicalDayEmbedded");
export interface TypicalDayEmbedded extends Entities.EmbeddedEntity {
  Type: "TypicalDayEmbedded";
  startWorkTime: string /*TimeSpan*/;
  startLunchTime: string /*TimeSpan*/;
  endLunchTime: string /*TimeSpan*/;
  endWorkTime: string /*TimeSpan*/;
}

export const UserContractEntity = new Type<UserContractEntity>("UserContract");
export interface UserContractEntity extends Entities.Entity {
  Type: "UserContract";
  name: string;
  averageWorkDay: number;
}

export module UserContractOperation {
  export const Save : Operations.ExecuteSymbol<UserContractEntity> = registerSymbol("Operation", "UserContractOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserContractEntity> = registerSymbol("Operation", "UserContractOperation.Delete");
}

export const UserDayStateEntity = new Type<UserDayStateEntity>("UserDayState");
export interface UserDayStateEntity extends Entities.Entity {
  Type: "UserDayState";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  locked: boolean;
}

export module UserDayStateOperation {
  export const Save : Operations.ExecuteSymbol<UserDayStateEntity> = registerSymbol("Operation", "UserDayStateOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserDayStateEntity> = registerSymbol("Operation", "UserDayStateOperation.Delete");
}

export const UserWorkLogMixin = new Type<UserWorkLogMixin>("UserWorkLogMixin");
export interface UserWorkLogMixin extends Entities.MixinEntity {
  Type: "UserWorkLogMixin";
  contract: Entities.Lite<UserContractEntity> | null;
  resourceNumber: number | null;
  position: string | null;
  specialResource: Entities.Lite<Documents.SpecialResourceEntity> | null;
  dLNName: string | null;
  typicalDay: TypicalDayEmbedded;
  principal: Entities.Lite<Authorization.UserEntity> | null;
  productionUnit: ProductionUnit | null;
  yearlyTarget: number;
}

export const WorkDayModel = new Type<WorkDayModel>("WorkDayModel");
export interface WorkDayModel extends Entities.ModelEntity {
  Type: "WorkDayModel";
  showGitCommits: boolean;
  showEvents: boolean;
  compareWithUser: Entities.Lite<Authorization.UserEntity> | null;
}

export const WorkDayRequestModel = new Type<WorkDayRequestModel>("WorkDayRequestModel");
export interface WorkDayRequestModel extends Entities.ModelEntity {
  Type: "WorkDayRequestModel";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
}

export const WorkLocationLogEntity = new Type<WorkLocationLogEntity>("WorkLocationLog");
export interface WorkLocationLogEntity extends Entities.Entity {
  Type: "WorkLocationLog";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  lastChange: string /*DateTime*/;
  inOffice: boolean;
}

export module WorkLocationLogMessage {
  export const WorkLocation = new MessageKey("WorkLocationLogMessage", "WorkLocation");
  export const AtTheOffice = new MessageKey("WorkLocationLogMessage", "AtTheOffice");
  export const AtHome = new MessageKey("WorkLocationLogMessage", "AtHome");
  export const WhereDoYouWorkToday = new MessageKey("WorkLocationLogMessage", "WhereDoYouWorkToday");
  export const WhereDidYouWork0 = new MessageKey("WorkLocationLogMessage", "WhereDidYouWork0");
  export const WhereWillYouBeWorking0 = new MessageKey("WorkLocationLogMessage", "WhereWillYouBeWorking0");
  export const WorkLocations = new MessageKey("WorkLocationLogMessage", "WorkLocations");
}

export module WorkLocationLogOperation {
  export const Save : Operations.ExecuteSymbol<WorkLocationLogEntity> = registerSymbol("Operation", "WorkLocationLogOperation.Save");
  export const Delete : Operations.DeleteSymbol<WorkLocationLogEntity> = registerSymbol("Operation", "WorkLocationLogOperation.Delete");
}

export module WorkLogAlert {
  export const WorkLogCreatedForYour : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogCreatedForYour");
  export const WorkLogModifiedForYour : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogModifiedForYour");
  export const WorkLogDeletedForYour : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogDeletedForYour");
  export const WorkLogRejected : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "WorkLogAlert.WorkLogRejected");
}

export module WorkLogAlertMessage {
  export const TargetHasBeenCreatedForYour = new MessageKey("WorkLogAlertMessage", "TargetHasBeenCreatedForYour");
  export const Target0HasBeenDeletedForYour = new MessageKey("WorkLogAlertMessage", "Target0HasBeenDeletedForYour");
  export const TargetHasBeenRejected = new MessageKey("WorkLogAlertMessage", "TargetHasBeenRejected");
}

export const WorkLogAssessmentModel = new Type<WorkLogAssessmentModel>("WorkLogAssessmentModel");
export interface WorkLogAssessmentModel extends Entities.ModelEntity {
  Type: "WorkLogAssessmentModel";
  rejectComment: string;
}

export const WorkLogBillingType = new EnumType<WorkLogBillingType>("WorkLogBillingType");
export type WorkLogBillingType =
  "Billable" |
  "NotBillable";

export const WorkLogEntity = new Type<WorkLogEntity>("WorkLog");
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
  isFicticious: boolean;
  ficticiousFrom: Entities.Lite<WorkLogEntity> | null;
  state: WorkLogState;
  assessedBy: Entities.Lite<Authorization.UserEntity> | null;
  rejectComment: string | null;
  createdByAbsenceTime: boolean;
}

export module WorkLogMessage {
  export const OrderConsumption = new MessageKey("WorkLogMessage", "OrderConsumption");
  export const IsOverlapping = new MessageKey("WorkLogMessage", "IsOverlapping");
  export const IsNotBillable = new MessageKey("WorkLogMessage", "IsNotBillable");
  export const TheTask0IsNotBillableCheckLabelsOrProjectBillingRules = new MessageKey("WorkLogMessage", "TheTask0IsNotBillableCheckLabelsOrProjectBillingRules");
  export const NoteYouCanOpenTheWorkLogInModalByPressingCtrlClick = new MessageKey("WorkLogMessage", "NoteYouCanOpenTheWorkLogInModalByPressingCtrlClick");
  export const TheWorkLogsBelongToDifferentProjects = new MessageKey("WorkLogMessage", "TheWorkLogsBelongToDifferentProjects");
  export const Consumed0From12Remaining = new MessageKey("WorkLogMessage", "Consumed0From12Remaining");
  export const Consumed0 = new MessageKey("WorkLogMessage", "Consumed0");
  export const OrderConsumed0Percent = new MessageKey("WorkLogMessage", "OrderConsumed0Percent");
  export const _0AndClone = new MessageKey("WorkLogMessage", "_0AndClone");
  export const MoreThanOneTaskAlreadyAssociatedToThisEvent = new MessageKey("WorkLogMessage", "MoreThanOneTaskAlreadyAssociatedToThisEvent");
  export const CommentIsMandatoryIn0 = new MessageKey("WorkLogMessage", "CommentIsMandatoryIn0");
  export const WorkLogsRecursive = new MessageKey("WorkLogMessage", "WorkLogsRecursive");
  export const WorkedHours = new MessageKey("WorkLogMessage", "WorkedHours");
  export const WorkedHoursRecursive = new MessageKey("WorkLogMessage", "WorkedHoursRecursive");
  export const ChangingWorkLogOlderThan0IsNotAllowed = new MessageKey("WorkLogMessage", "ChangingWorkLogOlderThan0IsNotAllowed");
  export const ChangingWorkLogWithGeneratedBillingDocumentIsNotAllowed = new MessageKey("WorkLogMessage", "ChangingWorkLogWithGeneratedBillingDocumentIsNotAllowed");
  export const ChangingWorkLogWithGeneratedDelimitationDocumentIsNotAllowed = new MessageKey("WorkLogMessage", "ChangingWorkLogWithGeneratedDelimitationDocumentIsNotAllowed");
  export const _0ShouldBeAliginedBy15Mins = new MessageKey("WorkLogMessage", "_0ShouldBeAliginedBy15Mins");
  export const TranslateToGerman = new MessageKey("WorkLogMessage", "TranslateToGerman");
  export const Billable = new MessageKey("WorkLogMessage", "Billable");
  export const Productive = new MessageKey("WorkLogMessage", "Productive");
  export const NotBillable = new MessageKey("WorkLogMessage", "NotBillable");
  export const Hours = new MessageKey("WorkLogMessage", "Hours");
  export const ProgressBar = new MessageKey("WorkLogMessage", "ProgressBar");
  export const DayIsLockedSoYouCanNotManipulateAnyWorkLog = new MessageKey("WorkLogMessage", "DayIsLockedSoYouCanNotManipulateAnyWorkLog");
  export const AlreadyApprovedByUser = new MessageKey("WorkLogMessage", "AlreadyApprovedByUser");
  export const AlreadyApproved = new MessageKey("WorkLogMessage", "AlreadyApproved");
  export const YouHaveNotBillingAccessInThisProject = new MessageKey("WorkLogMessage", "YouHaveNotBillingAccessInThisProject");
  export const ApprovementState = new MessageKey("WorkLogMessage", "ApprovementState");
  export const LockTheDay = new MessageKey("WorkLogMessage", "LockTheDay");
  export const UnlockTheDay = new MessageKey("WorkLogMessage", "UnlockTheDay");
  export const Locked = new MessageKey("WorkLogMessage", "Locked");
  export const DayIsLockedAndApproved = new MessageKey("WorkLogMessage", "DayIsLockedAndApproved");
  export const ProjectDoesNotAllowToCreateWorkLogOnClosedTask = new MessageKey("WorkLogMessage", "ProjectDoesNotAllowToCreateWorkLogOnClosedTask");
  export const OrderPositionBookableFromDoesntAllowToBookBefore0 = new MessageKey("WorkLogMessage", "OrderPositionBookableFromDoesntAllowToBookBefore0");
  export const OrderPositionBookableToDoesntAllowToBookAfter0 = new MessageKey("WorkLogMessage", "OrderPositionBookableToDoesntAllowToBookAfter0");
  export const WorkLogIsAssignedToBillableDocuments = new MessageKey("WorkLogMessage", "WorkLogIsAssignedToBillableDocuments");
  export const YouCanNotChangeAnApprovedWorkLog = new MessageKey("WorkLogMessage", "YouCanNotChangeAnApprovedWorkLog");
}

export module WorkLogOperation {
  export const CloneAsFicticious : Operations.ConstructSymbol_From<WorkLogEntity, WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.CloneAsFicticious");
  export const Save : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Save");
  export const Approve : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Approve");
  export const Reject : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Reject");
  export const CloneForUsers : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.CloneForUsers");
  export const CloneForDates : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.CloneForDates");
  export const RecalculateBillable : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.RecalculateBillable");
  export const SetOrderPosition : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.SetOrderPosition");
  export const AddToDelimitationDocument : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.AddToDelimitationDocument");
  export const RemoveFromDelimitationDocument : Operations.ExecuteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.RemoveFromDelimitationDocument");
  export const SyncWorkPlans : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "WorkLogOperation.SyncWorkPlans");
  export const Delete : Operations.DeleteSymbol<WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.Delete");
  export const SetBillableLabelAndRecalculate : Operations.ConstructSymbol_FromMany<Tasks.TaskEntity, WorkLogEntity> = registerSymbol("Operation", "WorkLogOperation.SetBillableLabelAndRecalculate");
}

export module WorklogPermission {
  export const ChangeOldWorkLogs : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.ChangeOldWorkLogs");
  export const AssessAllWorkLogs : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.AssessAllWorkLogs");
  export const UnlockApprovedDay : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.UnlockApprovedDay");
  export const EditLockedWorkLogs : Basics.PermissionSymbol = registerSymbol("Permission", "WorklogPermission.EditLockedWorkLogs");
}

export const WorkLogReminderChangeEntity = new Type<WorkLogReminderChangeEntity>("WorkLogReminderChange");
export interface WorkLogReminderChangeEntity extends Entities.Entity {
  Type: "WorkLogReminderChange";
  configuration: Entities.Lite<WorkLogReminderEntity>;
  previousStartDate: string /*DateOnly*/;
  newStartDate: string /*DateOnly*/;
  comment: string;
}

export module WorkLogReminderChangeOperation {
  export const Save : Operations.ExecuteSymbol<WorkLogReminderChangeEntity> = registerSymbol("Operation", "WorkLogReminderChangeOperation.Save");
  export const Delete : Operations.DeleteSymbol<WorkLogReminderChangeEntity> = registerSymbol("Operation", "WorkLogReminderChangeOperation.Delete");
}

export const WorkLogReminderEntity = new Type<WorkLogReminderEntity>("WorkLogReminder");
export interface WorkLogReminderEntity extends Entities.Entity {
  Type: "WorkLogReminder";
  user: Entities.Lite<Authorization.UserEntity>;
  reminderLevel: number;
  startDate: string /*DateOnly*/;
  minimumContractPercantage: number | null;
  checkDistance: number;
}

export module WorkLogReminderOperation {
  export const CreateWorkLogReminderFromUser : Operations.ConstructSymbol_From<WorkLogReminderEntity, Authorization.UserEntity> = registerSymbol("Operation", "WorkLogReminderOperation.CreateWorkLogReminderFromUser");
  export const Save : Operations.ExecuteSymbol<WorkLogReminderEntity> = registerSymbol("Operation", "WorkLogReminderOperation.Save");
  export const CheckWorkLogs : Operations.ExecuteSymbol<WorkLogReminderEntity> = registerSymbol("Operation", "WorkLogReminderOperation.CheckWorkLogs");
  export const Delete : Operations.DeleteSymbol<WorkLogReminderEntity> = registerSymbol("Operation", "WorkLogReminderOperation.Delete");
}

export module WorkLogReminderProcessAlgorithm {
  export const CheckWorkLogs : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "WorkLogReminderProcessAlgorithm.CheckWorkLogs");
}

export module WorkLogReminderTask {
  export const CheckWorkLogs : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "WorkLogReminderTask.CheckWorkLogs");
}

export const WorkLogState = new EnumType<WorkLogState>("WorkLogState");
export type WorkLogState =
  "Draft" |
  "Approved" |
  "Rejected";

export module WorkLogUserOperation {
  export const CheckWorkLogs : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "WorkLogUserOperation.CheckWorkLogs");
}

