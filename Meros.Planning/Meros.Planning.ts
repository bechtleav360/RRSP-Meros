//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Tasks from '../Meros.Tasks/Meros.Tasks'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Project from '../Meros.Project/Meros.Project'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'


export const AbsenceOverviewModel: Type<AbsenceOverviewModel> = new Type<AbsenceOverviewModel>("AbsenceOverviewModel");
export interface AbsenceOverviewModel extends Entities.ModelEntity {
  Type: "AbsenceOverviewModel";
  user: Entities.Lite<Authorization.UserEntity> | null;
  userGroup: Entities.Lite<Project.PlanningGroupEntity> | null;
  project: Entities.Lite<Project.ProjectEntity> | null;
  organizationalUnit: Project.OrganizationalUnitEntity | null;
  practice: Entities.Lite<Project.PracticeEntity> | null;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export namespace AbsenceTimeAlert {
  export const AbsenceTimeCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AbsenceTimeAlert.AbsenceTimeCreated");
  export const AbsenceTimeDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AbsenceTimeAlert.AbsenceTimeDeleted");
}

export namespace AbsenceTimeAlertMessage {
  export const _0IsAbsenceFrom1To2: MessageKey = new MessageKey("AbsenceTimeAlertMessage", "_0IsAbsenceFrom1To2");
  export const _0DeletedTheAbsenceFrom1To2: MessageKey = new MessageKey("AbsenceTimeAlertMessage", "_0DeletedTheAbsenceFrom1To2");
}

export const AbsenceTimeEmailModel: Type<AbsenceTimeEmailModel> = new Type<AbsenceTimeEmailModel>("AbsenceTimeEmailModel");
export interface AbsenceTimeEmailModel extends Entities.ModelEntity {
  Type: "AbsenceTimeEmailModel";
  user: Entities.Lite<Authorization.UserEntity>;
  additionalRecipients: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  endDate: string /*DateOnly*/;
  attachment: Files.FileEntity | null;
  additionalNote: string | null;
  accessToken: string;
}

export const AbsenceTimeEntity: Type<AbsenceTimeEntity> = new Type<AbsenceTimeEntity>("AbsenceTime");
export interface AbsenceTimeEntity extends Entities.Entity {
  Type: "AbsenceTime";
  user: Entities.Lite<Authorization.UserEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  type: AbsenceTimeType | null;
  state: AbsenceTimeState;
  hRSupervisor: Entities.Lite<Authorization.UserEntity> | null;
  additionalRecipients: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  emailSentAt: string /*DateTime*/ | null;
  isHalfDay: boolean;
  halfDay: HalfDayType | null;
  task: Entities.Lite<Tasks.TaskEntity> | null;
  comment: string | null;
}

export namespace AbsenceTimeMessage {
  export const IsOverlappingWithOtherAbsenceTime: MessageKey = new MessageKey("AbsenceTimeMessage", "IsOverlappingWithOtherAbsenceTime");
  export const AbsenceEmailRequiredDataIsNotSet: MessageKey = new MessageKey("AbsenceTimeMessage", "AbsenceEmailRequiredDataIsNotSet");
  export const Today: MessageKey = new MessageKey("AbsenceTimeMessage", "Today");
  export const _0Days: MessageKey = new MessageKey("AbsenceTimeMessage", "_0Days");
  export const IllnessIsNotChecked: MessageKey = new MessageKey("AbsenceTimeMessage", "IllnessIsNotChecked");
  export const AbsenceEmailAddressIsNotConfigured: MessageKey = new MessageKey("AbsenceTimeMessage", "AbsenceEmailAddressIsNotConfigured");
  export const HRSupervisorEmailIsNotConfigured: MessageKey = new MessageKey("AbsenceTimeMessage", "HRSupervisorEmailIsNotConfigured");
  export const DefaultEmailRecipients: MessageKey = new MessageKey("AbsenceTimeMessage", "DefaultEmailRecipients");
  export const InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription: MessageKey = new MessageKey("AbsenceTimeMessage", "InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription");
  export const HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual: MessageKey = new MessageKey("AbsenceTimeMessage", "HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual");
  export const HalfDayTypeIsNotSelected: MessageKey = new MessageKey("AbsenceTimeMessage", "HalfDayTypeIsNotSelected");
  export const ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC: MessageKey = new MessageKey("AbsenceTimeMessage", "ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC");
  export const AbsenceTimeTaskIsNotConfigured: MessageKey = new MessageKey("AbsenceTimeMessage", "AbsenceTimeTaskIsNotConfigured");
  export const WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory: MessageKey = new MessageKey("AbsenceTimeMessage", "WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory");
  export const SelectedTaskIsNotBookableForAbsenceTime: MessageKey = new MessageKey("AbsenceTimeMessage", "SelectedTaskIsNotBookableForAbsenceTime");
  export const Present: MessageKey = new MessageKey("AbsenceTimeMessage", "Present");
  export const Previous: MessageKey = new MessageKey("AbsenceTimeMessage", "Previous");
  export const Next: MessageKey = new MessageKey("AbsenceTimeMessage", "Next");
}

export namespace AbsenceTimeOperation {
  export const Create : Operations.ConstructSymbol_Simple<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Create");
  export const Save : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Save");
  export const SendEmail : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.SendEmail");
  export const Delete : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Delete");
}

export const AbsenceTimeState: EnumType<AbsenceTimeState> = new EnumType<AbsenceTimeState>("AbsenceTimeState");
export type AbsenceTimeState =
  "New" |
  "Saved" |
  "Sent" |
  "Deleted";

export const AbsenceTimeType: EnumType<AbsenceTimeType> = new EnumType<AbsenceTimeType>("AbsenceTimeType");
export type AbsenceTimeType =
  "Vacation" |
  "Illness" |
  "Other";

export const DayPlanEntity: Type<DayPlanEntity> = new Type<DayPlanEntity>("DayPlan");
export interface DayPlanEntity extends Entities.Entity {
  Type: "DayPlan";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  availableTime: number;
  projectPlans: Entities.MList<ProjectPlanEmbedded>;
  isHolidayFromCalendar: boolean;
  outlookAbsenceTime: number;
  otherAbsenceTime: number;
  upcomingProjectsTime: number;
  remainingTime: number;
}

export namespace DayPlanOperation {
  export const Save : Operations.ExecuteSymbol<DayPlanEntity> = registerSymbol("Operation", "DayPlanOperation.Save");
  export const SyncPlans : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "DayPlanOperation.SyncPlans");
  export const AddPublicHolidays : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "DayPlanOperation.AddPublicHolidays");
  export const Delete : Operations.DeleteSymbol<DayPlanEntity> = registerSymbol("Operation", "DayPlanOperation.Delete");
}

export const DefaultWeeklyProjectPlanEntity: Type<DefaultWeeklyProjectPlanEntity> = new Type<DefaultWeeklyProjectPlanEntity>("DefaultWeeklyProjectPlan");
export interface DefaultWeeklyProjectPlanEntity extends Entities.Entity {
  Type: "DefaultWeeklyProjectPlan";
  user: Entities.Lite<Authorization.UserEntity>;
  project: Entities.Lite<Project.ProjectEntity>;
  label: Entities.Lite<Tasks.LabelEntity> | null;
  time: number;
}

export namespace DefaultWeeklyProjectPlanOperation {
  export const Save : Operations.ExecuteSymbol<DefaultWeeklyProjectPlanEntity> = registerSymbol("Operation", "DefaultWeeklyProjectPlanOperation.Save");
  export const Delete : Operations.DeleteSymbol<DefaultWeeklyProjectPlanEntity> = registerSymbol("Operation", "DefaultWeeklyProjectPlanOperation.Delete");
}

export const DomainRolePlanningMixin: Type<DomainRolePlanningMixin> = new Type<DomainRolePlanningMixin>("DomainRolePlanningMixin");
export interface DomainRolePlanningMixin extends Entities.MixinEntity {
  Type: "DomainRolePlanningMixin";
  planning: Project.AccessLevel;
}

export const HalfDayType: EnumType<HalfDayType> = new EnumType<HalfDayType>("HalfDayType");
export type HalfDayType =
  "Morning" |
  "Afternoon";

export const ProjectPlanEmbedded: Type<ProjectPlanEmbedded> = new Type<ProjectPlanEmbedded>("ProjectPlanEmbedded");
export interface ProjectPlanEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectPlanEmbedded";
  time: number;
  project: Entities.Lite<Project.ProjectEntity>;
  label: Entities.Lite<Tasks.LabelEntity> | null;
}

export namespace PublicHolidayTask {
  export const SyncWorkLogs : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "PublicHolidayTask.SyncWorkLogs");
}

export const RasciFilterModel: Type<RasciFilterModel> = new Type<RasciFilterModel>("RasciFilterModel");
export interface RasciFilterModel extends Entities.ModelEntity {
  Type: "RasciFilterModel";
  task: string | null;
  role: string | null;
}

export const RASCIMatrixEntity: Type<RASCIMatrixEntity> = new Type<RASCIMatrixEntity>("RASCIMatrix");
export interface RASCIMatrixEntity extends Entities.Entity {
  Type: "RASCIMatrix";
  domain: Entities.Lite<Project.IDomainEntity>;
  name: string;
  roles: Entities.MList<RASCIRoleEntity>;
  tasks: Entities.MList<RASCIMatrixTaskEntity>;
}

export namespace RASCIMatrixOperation {
  export const CreateFromTemplate : Operations.ConstructSymbol_From<RASCIMatrixEntity, RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixOperation.CreateFromTemplate");
  export const Save : Operations.ExecuteSymbol<RASCIMatrixEntity> = registerSymbol("Operation", "RASCIMatrixOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixEntity> = registerSymbol("Operation", "RASCIMatrixOperation.Delete");
}

export const RASCIMatrixTaskEntity: Type<RASCIMatrixTaskEntity> = new Type<RASCIMatrixTaskEntity>("RASCIMatrixTask");
export interface RASCIMatrixTaskEntity extends Entities.Entity {
  Type: "RASCIMatrixTask";
  parent: Entities.Lite<RASCIMatrixEntity> | null;
  order: number;
  task: string;
  description: string | null;
  isHeader: boolean;
  roles: Entities.MList<RASCIMatrixTaskRoleEmbedded>;
}

export namespace RASCIMatrixTaskOperation {
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTaskEntity> = registerSymbol("Operation", "RASCIMatrixTaskOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTaskEntity> = registerSymbol("Operation", "RASCIMatrixTaskOperation.Delete");
}

export const RASCIMatrixTaskRoleEmbedded: Type<RASCIMatrixTaskRoleEmbedded> = new Type<RASCIMatrixTaskRoleEmbedded>("RASCIMatrixTaskRoleEmbedded");
export interface RASCIMatrixTaskRoleEmbedded extends Entities.EmbeddedEntity {
  Type: "RASCIMatrixTaskRoleEmbedded";
  role: RASCIRoleEntity;
  rASCI: string;
}

export const RASCIMatrixTemplateEntity: Type<RASCIMatrixTemplateEntity> = new Type<RASCIMatrixTemplateEntity>("RASCIMatrixTemplate");
export interface RASCIMatrixTemplateEntity extends Entities.Entity {
  Type: "RASCIMatrixTemplate";
  name: string;
  roles: Entities.MList<RASCIRoleEntity>;
  tasks: Entities.MList<RASCIMatrixTemplateTaskEntity>;
}

export namespace RASCIMatrixTemplateOperation {
  export const Clone : Operations.ConstructSymbol_From<RASCIMatrixTemplateEntity, RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Clone");
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Delete");
}

export const RASCIMatrixTemplateTaskEntity: Type<RASCIMatrixTemplateTaskEntity> = new Type<RASCIMatrixTemplateTaskEntity>("RASCIMatrixTemplateTask");
export interface RASCIMatrixTemplateTaskEntity extends Entities.Entity {
  Type: "RASCIMatrixTemplateTask";
  parent: Entities.Lite<RASCIMatrixTemplateEntity> | null;
  order: number;
  task: string;
  description: string | null;
  isHeader: boolean;
  roles: Entities.MList<RASCIMatrixTaskRoleEmbedded>;
}

export namespace RASCIMatrixTemplateTaskOperation {
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTemplateTaskEntity> = registerSymbol("Operation", "RASCIMatrixTemplateTaskOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTemplateTaskEntity> = registerSymbol("Operation", "RASCIMatrixTemplateTaskOperation.Delete");
}

export namespace RasciMessage {
  export const RASCITemplate: MessageKey = new MessageKey("RasciMessage", "RASCITemplate");
  export const ConfigRoles: MessageKey = new MessageKey("RasciMessage", "ConfigRoles");
  export const PleaseSelectRequiredRoles: MessageKey = new MessageKey("RasciMessage", "PleaseSelectRequiredRoles");
  export const Filters: MessageKey = new MessageKey("RasciMessage", "Filters");
  export const ApplyFilter: MessageKey = new MessageKey("RasciMessage", "ApplyFilter");
}

export const RASCIRoleEntity: Type<RASCIRoleEntity> = new Type<RASCIRoleEntity>("RASCIRole");
export interface RASCIRoleEntity extends Entities.Entity {
  Type: "RASCIRole";
  domain: Entities.Lite<Project.ProjectEntity> | null;
  name: string;
  assignedTo: Entities.MList<Entities.Entity>;
}

export namespace RASCIRoleOperation {
  export const Save : Operations.ExecuteSymbol<RASCIRoleEntity> = registerSymbol("Operation", "RASCIRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIRoleEntity> = registerSymbol("Operation", "RASCIRoleOperation.Delete");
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
  export const YourProjects: MessageKey = new MessageKey("ResourcePlanMessage", "YourProjects");
  export const YourRole: MessageKey = new MessageKey("ResourcePlanMessage", "YourRole");
  export const Items: MessageKey = new MessageKey("ResourcePlanMessage", "Items");
  export const NeedsAttention: MessageKey = new MessageKey("ResourcePlanMessage", "NeedsAttention");
  export const Progress: MessageKey = new MessageKey("ResourcePlanMessage", "Progress");
  export const GoodMorning0: MessageKey = new MessageKey("ResourcePlanMessage", "GoodMorning0");
  export const GoodAfternoon0: MessageKey = new MessageKey("ResourcePlanMessage", "GoodAfternoon0");
  export const HeresYourWorkOverviewForToday: MessageKey = new MessageKey("ResourcePlanMessage", "HeresYourWorkOverviewForToday");
  export const ActiveProjects: MessageKey = new MessageKey("ResourcePlanMessage", "ActiveProjects");
  export const TotalItems: MessageKey = new MessageKey("ResourcePlanMessage", "TotalItems");
  export const OnTrack: MessageKey = new MessageKey("ResourcePlanMessage", "OnTrack");
  export const ViewDetail: MessageKey = new MessageKey("ResourcePlanMessage", "ViewDetail");
  export const Previous: MessageKey = new MessageKey("ResourcePlanMessage", "Previous");
  export const Next: MessageKey = new MessageKey("ResourcePlanMessage", "Next");
  export const ShowDashboard: MessageKey = new MessageKey("ResourcePlanMessage", "ShowDashboard");
  export const DashboardNotFound: MessageKey = new MessageKey("ResourcePlanMessage", "DashboardNotFound");
  export const ProjectDashboardNotFound: MessageKey = new MessageKey("ResourcePlanMessage", "ProjectDashboardNotFound");
}

export const ResourcePlanModel: Type<ResourcePlanModel> = new Type<ResourcePlanModel>("ResourcePlanModel");
export interface ResourcePlanModel extends Entities.ModelEntity {
  Type: "ResourcePlanModel";
  userOrGroup: Entities.Lite<Entities.Entity>;
  viewType: string;
  valueType: ResourcePlanValueType;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  showWorkLog: boolean;
  showBillable: boolean;
  showForecast: boolean;
}

export const ResourcePlanRequest: Type<ResourcePlanRequest> = new Type<ResourcePlanRequest>("ResourcePlanRequest");
export interface ResourcePlanRequest extends Entities.ModelEntity {
  Type: "ResourcePlanRequest";
  userOrGroup: Entities.Lite<Entities.Entity>;
  valueType: ResourcePlanValueType;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const ResourcePlanValueType: EnumType<ResourcePlanValueType> = new EnumType<ResourcePlanValueType>("ResourcePlanValueType");
export type ResourcePlanValueType =
  "TotalHours" |
  "TotalDays" |
  "TypicalDay";

export const ResourcePlanViewType: EnumType<ResourcePlanViewType> = new EnumType<ResourcePlanViewType>("ResourcePlanViewType");
export type ResourcePlanViewType =
  "Daily" |
  "Weekly" |
  "Monthly";

export const TaskAbsenceMixin: Type<TaskAbsenceMixin> = new Type<TaskAbsenceMixin>("TaskAbsenceMixin");
export interface TaskAbsenceMixin extends Entities.MixinEntity {
  Type: "TaskAbsenceMixin";
  isBookableAsAbsenceTime: boolean;
}

export const UserWorkLoadModel: Type<UserWorkLoadModel> = new Type<UserWorkLoadModel>("UserWorkLoadModel");
export interface UserWorkLoadModel extends Entities.ModelEntity {
  Type: "UserWorkLoadModel";
  userOrGroup: Entities.Lite<Entities.Entity> | null;
  organizationalUnit: Project.OrganizationalUnitEntity | null;
  viewType: string;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

