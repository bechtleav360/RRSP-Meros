//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Tasks from '../../Meros.Tasks/Meros.Tasks'
import * as Scheduler from '../../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'


export const DayPlanEntity: Type<DayPlanEntity> = new Type<DayPlanEntity>("DayPlan");
export interface DayPlanEntity extends Entities.Entity {
  Type: "DayPlan";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  availableTime: number;
  domainPlans: Entities.MList<DomainPlanEmbedded>;
  isHolidayFromCalendar: boolean;
  outlookAbsenceTime: number;
  otherAbsenceTime: number;
  openForWorkTime: number;
  remainingTime: number;
}

export namespace DayPlanOperation {
  export const Save : Operations.ExecuteSymbol<DayPlanEntity> = registerSymbol("Operation", "DayPlanOperation.Save");
  export const SyncPlans : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "DayPlanOperation.SyncPlans");
  export const Delete : Operations.DeleteSymbol<DayPlanEntity> = registerSymbol("Operation", "DayPlanOperation.Delete");
}

export const DomainPlanEmbedded: Type<DomainPlanEmbedded> = new Type<DomainPlanEmbedded>("DomainPlanEmbedded");
export interface DomainPlanEmbedded extends Entities.EmbeddedEntity {
  Type: "DomainPlanEmbedded";
  time: number;
  domain: Entities.Lite<Project.IDomainEntity>;
  label: Entities.Lite<Tasks.TaskLabelEntity> | null;
}

export const NewUserPlanningModel: Type<NewUserPlanningModel> = new Type<NewUserPlanningModel>("NewUserPlanningModel");
export interface NewUserPlanningModel extends Entities.ModelEntity {
  Type: "NewUserPlanningModel";
  domain: Entities.Lite<Project.IDomainEntity>;
}

export const OverviewPlanRequest: Type<OverviewPlanRequest> = new Type<OverviewPlanRequest>("OverviewPlanRequest");
export interface OverviewPlanRequest extends Entities.ModelEntity {
  Type: "OverviewPlanRequest";
  userOrGroup: Entities.Lite<Entities.Entity>;
  viewType: OverviewViewType;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const OverviewViewType: EnumType<OverviewViewType> = new EnumType<OverviewViewType>("OverviewViewType");
export type OverviewViewType =
  "Weekly" |
  "Monthly";

export const PlanningColorBy: EnumType<PlanningColorBy> = new EnumType<PlanningColorBy>("PlanningColorBy");
export type PlanningColorBy =
  "Project" |
  "TypicalOrderType";

export namespace PublicHolidayTask {
  export const SyncWorkLogs : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "PublicHolidayTask.SyncWorkLogs");
}

export namespace UserPlanMessage {
  export const Absence: MessageKey = new MessageKey("UserPlanMessage", "Absence");
  export const WeekendsAndHolidays: MessageKey = new MessageKey("UserPlanMessage", "WeekendsAndHolidays");
  export const RemainingTime: MessageKey = new MessageKey("UserPlanMessage", "RemainingTime");
  export const OpenForWork: MessageKey = new MessageKey("UserPlanMessage", "OpenForWork");
  export const PlanSelected: MessageKey = new MessageKey("UserPlanMessage", "PlanSelected");
  export const Overtime: MessageKey = new MessageKey("UserPlanMessage", "Overtime");
  export const PleaseSelectHowManyHoursFor0YouPlanOnTeSelectedDays: MessageKey = new MessageKey("UserPlanMessage", "PleaseSelectHowManyHoursFor0YouPlanOnTeSelectedDays");
  export const WN: MessageKey = new MessageKey("UserPlanMessage", "WN");
  export const UserPlanning: MessageKey = new MessageKey("UserPlanMessage", "UserPlanning");
  export const ZeroSelectedDates: MessageKey = new MessageKey("UserPlanMessage", "ZeroSelectedDates");
  export const _0SelectedDates: MessageKey = new MessageKey("UserPlanMessage", "_0SelectedDates");
  export const Negative: MessageKey = new MessageKey("UserPlanMessage", "Negative");
  export const MoreThan24hPerDay: MessageKey = new MessageKey("UserPlanMessage", "MoreThan24hPerDay");
  export const WeekIsPartiallyPlanned: MessageKey = new MessageKey("UserPlanMessage", "WeekIsPartiallyPlanned");
  export const WeekIsNotPlanned: MessageKey = new MessageKey("UserPlanMessage", "WeekIsNotPlanned");
  export const Add: MessageKey = new MessageKey("UserPlanMessage", "Add");
  export const Replace: MessageKey = new MessageKey("UserPlanMessage", "Replace");
}

export const UserPlanningModel: Type<UserPlanningModel> = new Type<UserPlanningModel>("UserPlanningModel");
export interface UserPlanningModel extends Entities.ModelEntity {
  Type: "UserPlanningModel";
  user: Entities.Lite<Authorization.UserEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  colorBy: PlanningColorBy;
}

export const UserPlanningRequest: Type<UserPlanningRequest> = new Type<UserPlanningRequest>("UserPlanningRequest");
export interface UserPlanningRequest extends Entities.ModelEntity {
  Type: "UserPlanningRequest";
  user: Entities.Lite<Authorization.UserEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const UserWorkLoadModel: Type<UserWorkLoadModel> = new Type<UserWorkLoadModel>("UserWorkLoadModel");
export interface UserWorkLoadModel extends Entities.ModelEntity {
  Type: "UserWorkLoadModel";
  userOrGroup: Entities.Lite<Entities.Entity> | null;
  viewType: OverviewViewType;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  colorBy: PlanningColorBy;
}

export namespace WorkLoadMessage {
  export const WorkLoads: MessageKey = new MessageKey("WorkLoadMessage", "WorkLoads");
  export const Previous: MessageKey = new MessageKey("WorkLoadMessage", "Previous");
  export const Next: MessageKey = new MessageKey("WorkLoadMessage", "Next");
  export const AbsenceOverview: MessageKey = new MessageKey("WorkLoadMessage", "AbsenceOverview");
  export const ShowFilter: MessageKey = new MessageKey("WorkLoadMessage", "ShowFilter");
  export const HideFilter: MessageKey = new MessageKey("WorkLoadMessage", "HideFilter");
  export const PublicHolidays0: MessageKey = new MessageKey("WorkLoadMessage", "PublicHolidays0");
  export const OutlookVacationsAreSyncedWithYourPlan: MessageKey = new MessageKey("WorkLoadMessage", "OutlookVacationsAreSyncedWithYourPlan");
  export const YouCanSelectDateRangesByDraggingWithTheMouseHold0ToAddMultipleSelections: MessageKey = new MessageKey("WorkLoadMessage", "YouCanSelectDateRangesByDraggingWithTheMouseHold0ToAddMultipleSelections");
  export const Legend: MessageKey = new MessageKey("WorkLoadMessage", "Legend");
  export const ShowLess: MessageKey = new MessageKey("WorkLoadMessage", "ShowLess");
  export const ViewAll0: MessageKey = new MessageKey("WorkLoadMessage", "ViewAll0");
}

