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


export module AbsenceTimeAlert {
  export const AbsenceTimeCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AbsenceTimeAlert.AbsenceTimeCreated");
  export const AbsenceTimeDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AbsenceTimeAlert.AbsenceTimeDeleted");
}

export module AbsenceTimeAlertMessage {
  export const _0IsAbsenceFrom1To2 = new MessageKey("AbsenceTimeAlertMessage", "_0IsAbsenceFrom1To2");
  export const _0DeletedTheAbsenceFrom1To2 = new MessageKey("AbsenceTimeAlertMessage", "_0DeletedTheAbsenceFrom1To2");
}

export const AbsenceTimeEmailModel = new Type<AbsenceTimeEmailModel>("AbsenceTimeEmailModel");
export interface AbsenceTimeEmailModel extends Entities.ModelEntity {
  Type: "AbsenceTimeEmailModel";
  user: Entities.Lite<Authorization.UserEntity>;
  principals: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  otherPersons: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  endDate: string /*DateOnly*/;
  attachment: Files.FileEntity | null;
  additionalNote: string | null;
  accessToken: string;
}

export const AbsenceTimeEntity = new Type<AbsenceTimeEntity>("AbsenceTime");
export interface AbsenceTimeEntity extends Entities.Entity {
  Type: "AbsenceTime";
  user: Entities.Lite<Authorization.UserEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  type: AbsenceTimeType | null;
  state: AbsenceTimeState;
  hRSupervisor: Entities.Lite<Authorization.UserEntity> | null;
  principals: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  emailSentAt: string /*DateTime*/ | null;
  isHalfDay: boolean;
  halfDay: HalfDayType | null;
  task: Entities.Lite<Tasks.TaskEntity> | null;
  comment: string | null;
}

export module AbsenceTimeMessage {
  export const IsOverlappingWithOtherAbsenceTime = new MessageKey("AbsenceTimeMessage", "IsOverlappingWithOtherAbsenceTime");
  export const AbsenceEmailRequiredDataIsNotSet = new MessageKey("AbsenceTimeMessage", "AbsenceEmailRequiredDataIsNotSet");
  export const Today = new MessageKey("AbsenceTimeMessage", "Today");
  export const _0Days = new MessageKey("AbsenceTimeMessage", "_0Days");
  export const IllnessIsNotChecked = new MessageKey("AbsenceTimeMessage", "IllnessIsNotChecked");
  export const AbsenceEmailAddressIsNotConfigured = new MessageKey("AbsenceTimeMessage", "AbsenceEmailAddressIsNotConfigured");
  export const HRSupervisorEmailIsNotConfigured = new MessageKey("AbsenceTimeMessage", "HRSupervisorEmailIsNotConfigured");
  export const DefaultEmailRecipients = new MessageKey("AbsenceTimeMessage", "DefaultEmailRecipients");
  export const InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription = new MessageKey("AbsenceTimeMessage", "InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription");
  export const HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual = new MessageKey("AbsenceTimeMessage", "HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual");
  export const HalfDayTypeIsNotSelected = new MessageKey("AbsenceTimeMessage", "HalfDayTypeIsNotSelected");
  export const ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC = new MessageKey("AbsenceTimeMessage", "ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC");
  export const AbsenceTimeTaskIsNotConfigured = new MessageKey("AbsenceTimeMessage", "AbsenceTimeTaskIsNotConfigured");
  export const WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory = new MessageKey("AbsenceTimeMessage", "WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory");
  export const SelectedTaskIsNotBookableForAbsenceTime = new MessageKey("AbsenceTimeMessage", "SelectedTaskIsNotBookableForAbsenceTime");
}

export module AbsenceTimeOperation {
  export const Create : Operations.ConstructSymbol_Simple<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Create");
  export const Save : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Save");
  export const SendEmail : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.SendEmail");
  export const Delete : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Delete");
}

export const AbsenceTimeState = new EnumType<AbsenceTimeState>("AbsenceTimeState");
export type AbsenceTimeState =
  "New" |
  "Saved" |
  "Sent" |
  "Deleted";

export const AbsenceTimeType = new EnumType<AbsenceTimeType>("AbsenceTimeType");
export type AbsenceTimeType =
  "Vacation" |
  "Illness" |
  "Other";

export const DayPlanEntity = new Type<DayPlanEntity>("DayPlan");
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

export module DayPlanOperation {
  export const Save : Operations.ExecuteSymbol<DayPlanEntity> = registerSymbol("Operation", "DayPlanOperation.Save");
  export const SyncPlans : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "DayPlanOperation.SyncPlans");
  export const AddPublicHolidays : Operations.ExecuteSymbol<Scheduler.HolidayCalendarEntity> = registerSymbol("Operation", "DayPlanOperation.AddPublicHolidays");
  export const Delete : Operations.DeleteSymbol<DayPlanEntity> = registerSymbol("Operation", "DayPlanOperation.Delete");
}

export const DefaultWeeklyProjectPlanEntity = new Type<DefaultWeeklyProjectPlanEntity>("DefaultWeeklyProjectPlan");
export interface DefaultWeeklyProjectPlanEntity extends Entities.Entity {
  Type: "DefaultWeeklyProjectPlan";
  user: Entities.Lite<Authorization.UserEntity>;
  project: Entities.Lite<Project.ProjectEntity>;
  label: Entities.Lite<Tasks.LabelEntity> | null;
  time: number;
}

export module DefaultWeeklyProjectPlanOperation {
  export const Save : Operations.ExecuteSymbol<DefaultWeeklyProjectPlanEntity> = registerSymbol("Operation", "DefaultWeeklyProjectPlanOperation.Save");
  export const Delete : Operations.DeleteSymbol<DefaultWeeklyProjectPlanEntity> = registerSymbol("Operation", "DefaultWeeklyProjectPlanOperation.Delete");
}

export const HalfDayType = new EnumType<HalfDayType>("HalfDayType");
export type HalfDayType =
  "Morning" |
  "Afternoon";

export const NewItemPosition = new EnumType<NewItemPosition>("NewItemPosition");
export type NewItemPosition =
  "SiblingBefore" |
  "SiblingAfter" |
  "Child";

export const ProjectPlanEmbedded = new Type<ProjectPlanEmbedded>("ProjectPlanEmbedded");
export interface ProjectPlanEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectPlanEmbedded";
  time: number;
  project: Entities.Lite<Project.ProjectEntity>;
  label: Entities.Lite<Tasks.LabelEntity> | null;
}

export const ProjectRASCIMatrixEntity = new Type<ProjectRASCIMatrixEntity>("ProjectRASCIMatrix");
export interface ProjectRASCIMatrixEntity extends Entities.Entity {
  Type: "ProjectRASCIMatrix";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  roles: Entities.MList<ProjectRoleEntity>;
  tasks: Entities.MList<ProjectRASCIMatrixTaskEntity>;
}

export module ProjectRASCIMatrixOperation {
  export const CreateFromTemplate : Operations.ConstructSymbol_From<ProjectRASCIMatrixEntity, RASCIMatrixTemplateEntity> = registerSymbol("Operation", "ProjectRASCIMatrixOperation.CreateFromTemplate");
  export const Save : Operations.ExecuteSymbol<ProjectRASCIMatrixEntity> = registerSymbol("Operation", "ProjectRASCIMatrixOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRASCIMatrixEntity> = registerSymbol("Operation", "ProjectRASCIMatrixOperation.Delete");
}

export const ProjectRASCIMatrixTaskEntity = new Type<ProjectRASCIMatrixTaskEntity>("ProjectRASCIMatrixTask");
export interface ProjectRASCIMatrixTaskEntity extends Entities.Entity {
  Type: "ProjectRASCIMatrixTask";
  parent: Entities.Lite<ProjectRASCIMatrixEntity> | null;
  order: number;
  task: string;
  description: string | null;
  isHeader: boolean;
  roles: Entities.MList<RASCIMatrixTaskRoleEmbedded>;
}

export module ProjectRASCIMatrixTaskOperation {
  export const Save : Operations.ExecuteSymbol<ProjectRASCIMatrixTaskEntity> = registerSymbol("Operation", "ProjectRASCIMatrixTaskOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRASCIMatrixTaskEntity> = registerSymbol("Operation", "ProjectRASCIMatrixTaskOperation.Delete");
}

export const ProjectRoleEntity = new Type<ProjectRoleEntity>("ProjectRole");
export interface ProjectRoleEntity extends Entities.Entity {
  Type: "ProjectRole";
  project: Entities.Lite<Project.ProjectEntity> | null;
  name: string;
  assignedTo: Entities.MList<Entities.Entity>;
}

export module ProjectRoleOperation {
  export const Save : Operations.ExecuteSymbol<ProjectRoleEntity> = registerSymbol("Operation", "ProjectRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRoleEntity> = registerSymbol("Operation", "ProjectRoleOperation.Delete");
}

export module PublicHolidayTask {
  export const SyncWorkLogs : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "PublicHolidayTask.SyncWorkLogs");
}

export const RasciFilterModel = new Type<RasciFilterModel>("RasciFilterModel");
export interface RasciFilterModel extends Entities.ModelEntity {
  Type: "RasciFilterModel";
  task: string | null;
  role: string | null;
}

export const RASCIMatrixTaskRoleEmbedded = new Type<RASCIMatrixTaskRoleEmbedded>("RASCIMatrixTaskRoleEmbedded");
export interface RASCIMatrixTaskRoleEmbedded extends Entities.EmbeddedEntity {
  Type: "RASCIMatrixTaskRoleEmbedded";
  role: ProjectRoleEntity;
  rASCI: string;
}

export const RASCIMatrixTemplateEntity = new Type<RASCIMatrixTemplateEntity>("RASCIMatrixTemplate");
export interface RASCIMatrixTemplateEntity extends Entities.Entity {
  Type: "RASCIMatrixTemplate";
  name: string;
  roles: Entities.MList<ProjectRoleEntity>;
  tasks: Entities.MList<RASCIMatrixTemplateTaskEntity>;
}

export module RASCIMatrixTemplateOperation {
  export const Clone : Operations.ConstructSymbol_From<RASCIMatrixTemplateEntity, RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Clone");
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Delete");
}

export const RASCIMatrixTemplateTaskEntity = new Type<RASCIMatrixTemplateTaskEntity>("RASCIMatrixTemplateTask");
export interface RASCIMatrixTemplateTaskEntity extends Entities.Entity {
  Type: "RASCIMatrixTemplateTask";
  parent: Entities.Lite<RASCIMatrixTemplateEntity> | null;
  order: number;
  task: string;
  description: string | null;
  isHeader: boolean;
  roles: Entities.MList<RASCIMatrixTaskRoleEmbedded>;
}

export module RASCIMatrixTemplateTaskOperation {
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTemplateTaskEntity> = registerSymbol("Operation", "RASCIMatrixTemplateTaskOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTemplateTaskEntity> = registerSymbol("Operation", "RASCIMatrixTemplateTaskOperation.Delete");
}

export module RasciMessage {
  export const RASCITemplate = new MessageKey("RasciMessage", "RASCITemplate");
  export const ConfigRoles = new MessageKey("RasciMessage", "ConfigRoles");
  export const PleaseSelectRequiredRoles = new MessageKey("RasciMessage", "PleaseSelectRequiredRoles");
  export const Filters = new MessageKey("RasciMessage", "Filters");
  export const ApplyFilter = new MessageKey("RasciMessage", "ApplyFilter");
}

export module ResourcePlanMessage {
  export const ApplyFilters = new MessageKey("ResourcePlanMessage", "ApplyFilters");
  export const GetDefault = new MessageKey("ResourcePlanMessage", "GetDefault");
  export const SavePlans = new MessageKey("ResourcePlanMessage", "SavePlans");
  export const UnsavedPlans = new MessageKey("ResourcePlanMessage", "UnsavedPlans");
  export const ThereAreSomeUnsavedPlansContinueAnyway = new MessageKey("ResourcePlanMessage", "ThereAreSomeUnsavedPlansContinueAnyway");
  export const LoseChangesAndContinue = new MessageKey("ResourcePlanMessage", "LoseChangesAndContinue");
  export const AddProjects = new MessageKey("ResourcePlanMessage", "AddProjects");
  export const RemoveProject = new MessageKey("ResourcePlanMessage", "RemoveProject");
  export const ShowUsers = new MessageKey("ResourcePlanMessage", "ShowUsers");
  export const HideUsers = new MessageKey("ResourcePlanMessage", "HideUsers");
  export const OtherProjects = new MessageKey("ResourcePlanMessage", "OtherProjects");
  export const RemoveProjectFromGroup = new MessageKey("ResourcePlanMessage", "RemoveProjectFromGroup");
  export const AreYouSureYouWantToRemove0ProjectFrom1Group = new MessageKey("ResourcePlanMessage", "AreYouSureYouWantToRemove0ProjectFrom1Group");
  export const ProjectsCanNotHavePlannedTimeOnHolidays = new MessageKey("ResourcePlanMessage", "ProjectsCanNotHavePlannedTimeOnHolidays");
  export const OtherAbsenceTimeCanNotSetOnHolidays = new MessageKey("ResourcePlanMessage", "OtherAbsenceTimeCanNotSetOnHolidays");
  export const OutlookVacationsAreSyncedWithYourPlan = new MessageKey("ResourcePlanMessage", "OutlookVacationsAreSyncedWithYourPlan");
  export const SyncOutlookVacations = new MessageKey("ResourcePlanMessage", "SyncOutlookVacations");
  export const HolidayAndAbsences = new MessageKey("ResourcePlanMessage", "HolidayAndAbsences");
  export const ExportToExcel = new MessageKey("ResourcePlanMessage", "ExportToExcel");
  export const From0To1 = new MessageKey("ResourcePlanMessage", "From0To1");
  export const SumInHours = new MessageKey("ResourcePlanMessage", "SumInHours");
  export const SumInDays = new MessageKey("ResourcePlanMessage", "SumInDays");
  export const PDInDays = new MessageKey("ResourcePlanMessage", "PDInDays");
  export const TimePerWeek = new MessageKey("ResourcePlanMessage", "TimePerWeek");
  export const ExportIsPossibleOnlyWhenViewTypeIsMonthlyAndValueTypeIsNotTypicalDay = new MessageKey("ResourcePlanMessage", "ExportIsPossibleOnlyWhenViewTypeIsMonthlyAndValueTypeIsNotTypicalDay");
  export const AverageDailyRateIsNotDefined = new MessageKey("ResourcePlanMessage", "AverageDailyRateIsNotDefined");
  export const AverageDailyRateIs0 = new MessageKey("ResourcePlanMessage", "AverageDailyRateIs0");
  export const ResourcePlanning = new MessageKey("ResourcePlanMessage", "ResourcePlanning");
  export const WorkLoads = new MessageKey("ResourcePlanMessage", "WorkLoads");
  export const ShowFilter = new MessageKey("ResourcePlanMessage", "ShowFilter");
  export const HideFilter = new MessageKey("ResourcePlanMessage", "HideFilter");
  export const PublicHolidays0 = new MessageKey("ResourcePlanMessage", "PublicHolidays0");
  export const TheseAreProjectsThatAreCurrentlyBeingPlannedSuchAsProjectsThatAriseFromWinningTenders = new MessageKey("ResourcePlanMessage", "TheseAreProjectsThatAreCurrentlyBeingPlannedSuchAsProjectsThatAriseFromWinningTenders");
}

export const ResourcePlanModel = new Type<ResourcePlanModel>("ResourcePlanModel");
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

export const ResourcePlanRequest = new Type<ResourcePlanRequest>("ResourcePlanRequest");
export interface ResourcePlanRequest extends Entities.ModelEntity {
  Type: "ResourcePlanRequest";
  userOrGroup: Entities.Lite<Entities.Entity>;
  valueType: ResourcePlanValueType;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const ResourcePlanValueType = new EnumType<ResourcePlanValueType>("ResourcePlanValueType");
export type ResourcePlanValueType =
  "TotalHours" |
  "TotalDays" |
  "TypicalDay";

export const ResourcePlanViewType = new EnumType<ResourcePlanViewType>("ResourcePlanViewType");
export type ResourcePlanViewType =
  "Daily" |
  "Weekly" |
  "Monthly";

export module SkillCertificateFileType {
  export const Certificate : Files.FileTypeSymbol = registerSymbol("FileType", "SkillCertificateFileType.Certificate");
}

export const SkillGroupEntity = new Type<SkillGroupEntity>("SkillGroup");
export interface SkillGroupEntity extends Entities.Entity {
  Type: "SkillGroup";
  name: string;
}

export module SkillGroupOperation {
  export const Save : Operations.ExecuteSymbol<SkillGroupEntity> = registerSymbol("Operation", "SkillGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillGroupEntity> = registerSymbol("Operation", "SkillGroupOperation.Delete");
}

export const SkillLevel = new EnumType<SkillLevel>("SkillLevel");
export type SkillLevel =
  "Beginner" |
  "Intermediate" |
  "Advanced" |
  "Professional" |
  "Master";

export const SkillMatrixModel = new Type<SkillMatrixModel>("SkillMatrixModel");
export interface SkillMatrixModel extends Entities.ModelEntity {
  Type: "SkillMatrixModel";
  user: Entities.Lite<Authorization.UserEntity> | null;
  skillGroup: Entities.Lite<SkillGroupEntity> | null;
  skillSubGroup: Entities.Lite<SkillSubGroupEntity> | null;
  level: SkillLevel | null;
  title: string | null;
}

export const SkillSubGroupEntity = new Type<SkillSubGroupEntity>("SkillSubGroup");
export interface SkillSubGroupEntity extends Entities.Entity {
  Type: "SkillSubGroup";
  group: Entities.Lite<SkillGroupEntity>;
  name: string;
  description: string | null;
}

export module SkillSubGroupOperation {
  export const Save : Operations.ExecuteSymbol<SkillSubGroupEntity> = registerSymbol("Operation", "SkillSubGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillSubGroupEntity> = registerSymbol("Operation", "SkillSubGroupOperation.Delete");
}

export const TaskAbsenceMixin = new Type<TaskAbsenceMixin>("TaskAbsenceMixin");
export interface TaskAbsenceMixin extends Entities.MixinEntity {
  Type: "TaskAbsenceMixin";
  isBookableAsAbsenceTime: boolean;
}

export const UserSkillCertificateEmbedded = new Type<UserSkillCertificateEmbedded>("UserSkillCertificateEmbedded");
export interface UserSkillCertificateEmbedded extends Entities.EmbeddedEntity {
  Type: "UserSkillCertificateEmbedded";
  title: string;
  issuer: string | null;
  date: string /*DateOnly*/ | null;
  expireDate: string /*DateOnly*/ | null;
  certificateFile: Files.FilePathEmbedded | null;
}

export const UserSkillEntity = new Type<UserSkillEntity>("UserSkill");
export interface UserSkillEntity extends Entities.Entity {
  Type: "UserSkill";
  user: Entities.Lite<Authorization.UserEntity>;
  skillSubGroup: SkillSubGroupEntity;
  title: string;
  level: SkillLevel;
  certificates: Entities.MList<UserSkillCertificateEmbedded>;
  experiences: Entities.MList<UserSkillExperienceEmbedded>;
  trainings: Entities.MList<UserSkillTrainingEmbedded>;
}

export const UserSkillExperienceEmbedded = new Type<UserSkillExperienceEmbedded>("UserSkillExperienceEmbedded");
export interface UserSkillExperienceEmbedded extends Entities.EmbeddedEntity {
  Type: "UserSkillExperienceEmbedded";
  title: string;
  company: string | null;
  from: string /*DateOnly*/ | null;
  to: string /*DateOnly*/ | null;
}

export module UserSkillMessage {
  export const Optional = new MessageKey("UserSkillMessage", "Optional");
  export const SkillMatrix = new MessageKey("UserSkillMessage", "SkillMatrix");
  export const MySkills = new MessageKey("UserSkillMessage", "MySkills");
}

export module UserSkillOperation {
  export const Save : Operations.ExecuteSymbol<UserSkillEntity> = registerSymbol("Operation", "UserSkillOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserSkillEntity> = registerSymbol("Operation", "UserSkillOperation.Delete");
}

export const UserSkillTrainingEmbedded = new Type<UserSkillTrainingEmbedded>("UserSkillTrainingEmbedded");
export interface UserSkillTrainingEmbedded extends Entities.EmbeddedEntity {
  Type: "UserSkillTrainingEmbedded";
  title: string;
  institue: string | null;
  date: string /*DateOnly*/ | null;
  duration: number | null;
}

export const UserWorkLoadModel = new Type<UserWorkLoadModel>("UserWorkLoadModel");
export interface UserWorkLoadModel extends Entities.ModelEntity {
  Type: "UserWorkLoadModel";
  userOrGroup: Entities.Lite<Entities.Entity> | null;
  viewType: string;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const WBSItemEntity = new Type<WBSItemEntity>("WBSItem");
export interface WBSItemEntity extends Entities.Entity {
  Type: "WBSItem";
  project: Entities.Lite<Project.ProjectEntity>;
  code: string | null;
  deliveryItem: string;
  description: string | null;
  estimate: number | null;
  uncertainty: number | null;
  skillOrArea: string | null;
  isRoadmap: boolean;
  isEpic: boolean;
  isBookable: boolean;
  parent: Entities.Lite<WBSItemEntity> | null;
}

export module WBSItemOperation {
  export const Save : Operations.ExecuteSymbol<WBSItemEntity> = registerSymbol("Operation", "WBSItemOperation.Save");
  export const Delete : Operations.DeleteSymbol<WBSItemEntity> = registerSymbol("Operation", "WBSItemOperation.Delete");
}

export module WBSMessage {
  export const WorkBreakdownStructure = new MessageKey("WBSMessage", "WorkBreakdownStructure");
  export const Code = new MessageKey("WBSMessage", "Code");
  export const TableEditor = new MessageKey("WBSMessage", "TableEditor");
  export const VisualEditor = new MessageKey("WBSMessage", "VisualEditor");
  export const Save = new MessageKey("WBSMessage", "Save");
  export const Delete = new MessageKey("WBSMessage", "Delete");
  export const PleaseConfirmYouWantToDeleteNode0WithAllSubNodes = new MessageKey("WBSMessage", "PleaseConfirmYouWantToDeleteNode0WithAllSubNodes");
}

export const WBSModel = new Type<WBSModel>("WBSModel");
export interface WBSModel extends Entities.ModelEntity {
  Type: "WBSModel";
  project: Entities.Lite<Project.ProjectEntity>;
  wBSItems: Entities.MList<WBSItemEntity>;
}

