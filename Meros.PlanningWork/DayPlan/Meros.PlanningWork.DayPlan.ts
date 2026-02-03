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
  export const AddPublicHolidays : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "DayPlanOperation.AddPublicHolidays");
  export const Delete : Operations.DeleteSymbol<DayPlanEntity> = registerSymbol("Operation", "DayPlanOperation.Delete");
}

export const DomainPlanEmbedded: Type<DomainPlanEmbedded> = new Type<DomainPlanEmbedded>("DomainPlanEmbedded");
export interface DomainPlanEmbedded extends Entities.EmbeddedEntity {
  Type: "DomainPlanEmbedded";
  time: number;
  domain: Entities.Lite<Project.IDomainEntity>;
  label: Entities.Lite<Tasks.LabelEntity> | null;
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

export namespace ResourcePlanMessage {
  export const ApplyFilters: MessageKey = new MessageKey("ResourcePlanMessage", "ApplyFilters");
  export const GetDefault: MessageKey = new MessageKey("ResourcePlanMessage", "GetDefault");
  export const SavePlans: MessageKey = new MessageKey("ResourcePlanMessage", "SavePlans");
  export const UnsavedPlans: MessageKey = new MessageKey("ResourcePlanMessage", "UnsavedPlans");
  export const ThereAreSomeUnsavedPlansContinueAnyway: MessageKey = new MessageKey("ResourcePlanMessage", "ThereAreSomeUnsavedPlansContinueAnyway");
  export const LoseChangesAndContinue: MessageKey = new MessageKey("ResourcePlanMessage", "LoseChangesAndContinue");
  export const AddProjects: MessageKey = new MessageKey("ResourcePlanMessage", "AddProjects");
  export const RemoveProject: MessageKey = new MessageKey("ResourcePlanMessage", "RemoveProject");
  export const ShowUsers: MessageKey = new MessageKey("ResourcePlanMessage", "ShowUsers");
  export const HideUsers: MessageKey = new MessageKey("ResourcePlanMessage", "HideUsers");
  export const OtherProjects: MessageKey = new MessageKey("ResourcePlanMessage", "OtherProjects");
  export const RemoveProjectFromGroup: MessageKey = new MessageKey("ResourcePlanMessage", "RemoveProjectFromGroup");
  export const AreYouSureYouWantToRemove0ProjectFrom1Group: MessageKey = new MessageKey("ResourcePlanMessage", "AreYouSureYouWantToRemove0ProjectFrom1Group");
  export const ProjectsCanNotHavePlannedTimeOnHolidays: MessageKey = new MessageKey("ResourcePlanMessage", "ProjectsCanNotHavePlannedTimeOnHolidays");
  export const OtherAbsenceTimeCanNotSetOnHolidays: MessageKey = new MessageKey("ResourcePlanMessage", "OtherAbsenceTimeCanNotSetOnHolidays");
  export const OutlookVacationsAreSyncedWithYourPlan: MessageKey = new MessageKey("ResourcePlanMessage", "OutlookVacationsAreSyncedWithYourPlan");
  export const SyncOutlookVacations: MessageKey = new MessageKey("ResourcePlanMessage", "SyncOutlookVacations");
  export const HolidayAndAbsences: MessageKey = new MessageKey("ResourcePlanMessage", "HolidayAndAbsences");
  export const ExportToExcel: MessageKey = new MessageKey("ResourcePlanMessage", "ExportToExcel");
  export const From0To1: MessageKey = new MessageKey("ResourcePlanMessage", "From0To1");
  export const SumInHours: MessageKey = new MessageKey("ResourcePlanMessage", "SumInHours");
  export const SumInDays: MessageKey = new MessageKey("ResourcePlanMessage", "SumInDays");
  export const PDInDays: MessageKey = new MessageKey("ResourcePlanMessage", "PDInDays");
  export const TimePerWeek: MessageKey = new MessageKey("ResourcePlanMessage", "TimePerWeek");
  export const ExportIsPossibleOnlyWhenViewTypeIsMonthlyAndValueTypeIsNotTypicalDay: MessageKey = new MessageKey("ResourcePlanMessage", "ExportIsPossibleOnlyWhenViewTypeIsMonthlyAndValueTypeIsNotTypicalDay");
  export const AverageDailyRateIsNotDefined: MessageKey = new MessageKey("ResourcePlanMessage", "AverageDailyRateIsNotDefined");
  export const AverageDailyRateIs0: MessageKey = new MessageKey("ResourcePlanMessage", "AverageDailyRateIs0");
  export const ResourcePlanning: MessageKey = new MessageKey("ResourcePlanMessage", "ResourcePlanning");
  export const WorkLoads: MessageKey = new MessageKey("ResourcePlanMessage", "WorkLoads");
  export const ShowFilter: MessageKey = new MessageKey("ResourcePlanMessage", "ShowFilter");
  export const HideFilter: MessageKey = new MessageKey("ResourcePlanMessage", "HideFilter");
  export const PublicHolidays0: MessageKey = new MessageKey("ResourcePlanMessage", "PublicHolidays0");
  export const TheseAreProjectsThatAreCurrentlyBeingPlannedSuchAsProjectsThatAriseFromWinningTenders: MessageKey = new MessageKey("ResourcePlanMessage", "TheseAreProjectsThatAreCurrentlyBeingPlannedSuchAsProjectsThatAriseFromWinningTenders");
  export const AbsenceOverview: MessageKey = new MessageKey("ResourcePlanMessage", "AbsenceOverview");
  export const ResourcePlanTableForProjects: MessageKey = new MessageKey("ResourcePlanMessage", "ResourcePlanTableForProjects");
  export const CollapseDetails: MessageKey = new MessageKey("ResourcePlanMessage", "CollapseDetails");
  export const ExpandDetails: MessageKey = new MessageKey("ResourcePlanMessage", "ExpandDetails");
  export const OptionsForProjectMember: MessageKey = new MessageKey("ResourcePlanMessage", "OptionsForProjectMember");
  export const ActiveProjects: MessageKey = new MessageKey("ResourcePlanMessage", "ActiveProjects");
  export const TotalItems: MessageKey = new MessageKey("ResourcePlanMessage", "TotalItems");
  export const OnTrack: MessageKey = new MessageKey("ResourcePlanMessage", "OnTrack");
  export const Previous: MessageKey = new MessageKey("ResourcePlanMessage", "Previous");
  export const Next: MessageKey = new MessageKey("ResourcePlanMessage", "Next");
  export const YouCanSelectDateRangesByDraggingWithTheMouseHold0ToAddMultipleSelections: MessageKey = new MessageKey("ResourcePlanMessage", "YouCanSelectDateRangesByDraggingWithTheMouseHold0ToAddMultipleSelections");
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

