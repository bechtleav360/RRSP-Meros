//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Templates from '../../Framework/Extensions/Signum.Mailing/Signum.Mailing.Templates'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'

import { FilterOption } from '@framework/Search';

export interface ProtocolPointFilterModel{
   extraFilterOptions: FilterOption[];
}

export module AccessTokenProtocol {
  export const Confluence : Project.AccessTokenTypeSymbol = registerSymbol("AccessTokenType", "AccessTokenProtocol.Confluence");
}

export const AgendaPointEmbedded = new Type<AgendaPointEmbedded>("AgendaPointEmbedded");
export interface AgendaPointEmbedded extends Entities.EmbeddedEntity {
  Type: "AgendaPointEmbedded";
  index: number;
  description: string;
}

export const MeetingProtocolEmailTemplateType = new EnumType<MeetingProtocolEmailTemplateType>("MeetingProtocolEmailTemplateType");
export type MeetingProtocolEmailTemplateType =
  "Internal" |
  "Exteranl";

export const MeetingProtocolEntity = new Type<MeetingProtocolEntity>("MeetingProtocol");
export interface MeetingProtocolEntity extends Entities.Entity {
  Type: "MeetingProtocol";
  creationDate: string /*DateTime*/;
  project: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  title: string | null;
  type: ProtocolTypeEntity;
  index: number | null;
  date: string /*DateOnly*/;
  startTime: string /*TimeOnly*/ | null;
  endTime: string /*TimeOnly*/ | null;
  version: string;
  attachments: Entities.MList<Files.FilePathEmbedded>;
  participants: Entities.MList<ParticipantEmbedded>;
  agenda: Entities.MList<AgendaPointEmbedded>;
  protocolPoints: Entities.MList<ProtocolPointEntity>;
  generatedFile: Files.FilePathEmbedded | null;
  confluenceId: number | null;
  isConfidential: boolean;
}

export module MeetingProtocolFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "MeetingProtocolFileType.ReportFile");
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "MeetingProtocolFileType.Attachment");
}

export module MeetingProtocolOperation {
  export const CreateMeetingProtocolFromProject : Operations.ConstructSymbol_From<MeetingProtocolEntity, Project.ProjectEntity> = registerSymbol("Operation", "MeetingProtocolOperation.CreateMeetingProtocolFromProject");
  export const CreateNextFromMeetingProtocol : Operations.ConstructSymbol_From<MeetingProtocolEntity, MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.CreateNextFromMeetingProtocol");
  export const MigrateToAnotherProject : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.MigrateToAnotherProject");
  export const Save : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.Save");
  export const AutoSave : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.AutoSave");
  export const Generate : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.Generate");
  export const SendToConfluence : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.SendToConfluence");
  export const SendEmail : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.SendEmail");
  export const Delete : Operations.DeleteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.Delete");
  export const ChangeEncryptionPassword : Operations.ExecuteSymbol<Project.ProjectEntity> = registerSymbol("Operation", "MeetingProtocolOperation.ChangeEncryptionPassword");
}

export const MilestoneEntity = new Type<MilestoneEntity>("Milestone");
export interface MilestoneEntity extends Entities.Entity {
  Type: "Milestone";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  startDate: string /*DateOnly*/;
  targetDate: string /*DateOnly*/;
  uncertainity: number | null;
  description: string | null;
  responsible: Entities.Lite<Authorization.UserEntity>;
  prerequisiteMilestone: Entities.Lite<MilestoneEntity> | null;
  color: string | null;
  order: number;
}

export module MilestoneOperation {
  export const Save : Operations.ExecuteSymbol<MilestoneEntity> = registerSymbol("Operation", "MilestoneOperation.Save");
  export const Delete : Operations.DeleteSymbol<MilestoneEntity> = registerSymbol("Operation", "MilestoneOperation.Delete");
}

export const ParticipantEmbedded = new Type<ParticipantEmbedded>("ParticipantEmbedded");
export interface ParticipantEmbedded extends Entities.EmbeddedEntity {
  Type: "ParticipantEmbedded";
  member: Project.IProjectMember;
  position: Entities.Lite<Project.ProjectPositionEntity>;
  state: ParticupantState | null;
}

export const ParticupantState = new EnumType<ParticupantState>("ParticupantState");
export type ParticupantState =
  "Present" |
  "Notified";

export const ProjectCompanyEntity = new Type<ProjectCompanyEntity>("ProjectCompany");
export interface ProjectCompanyEntity extends Entities.Entity {
  Type: "ProjectCompany";
  name: string;
  project: Entities.Lite<Project.ProjectEntity>;
}

export module ProjectCompanyOperation {
  export const Save : Operations.ExecuteSymbol<ProjectCompanyEntity> = registerSymbol("Operation", "ProjectCompanyOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectCompanyEntity> = registerSymbol("Operation", "ProjectCompanyOperation.Delete");
}

export const ProjectEmailTemplateEmbedded = new Type<ProjectEmailTemplateEmbedded>("ProjectEmailTemplateEmbedded");
export interface ProjectEmailTemplateEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectEmailTemplateEmbedded";
  meetingProtocolInternalEmailTemplate: Entities.Lite<Templates.EmailTemplateEntity>;
  meetingProtocolExternalEmailTemplate: Entities.Lite<Templates.EmailTemplateEntity>;
}

export const ProjectProtocolMixin = new Type<ProjectProtocolMixin>("ProjectProtocolMixin");
export interface ProjectProtocolMixin extends Entities.MixinEntity {
  Type: "ProjectProtocolMixin";
  pushConfluence: PushConfluenceEmbedded | null;
  emailTemplate: ProjectEmailTemplateEmbedded | null;
  encryptMeetingProtocols: boolean;
  encryptedSecret: string | null;
}

export const ProjectProtocolTemplateEntity = new Type<ProjectProtocolTemplateEntity>("ProjectProtocolTemplate");
export interface ProjectProtocolTemplateEntity extends Entities.Entity {
  Type: "ProjectProtocolTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export module ProjectProtocolTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectProtocolTemplateEntity> = registerSymbol("Operation", "ProjectProtocolTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectProtocolTemplateEntity> = registerSymbol("Operation", "ProjectProtocolTemplateOperation.Delete");
}

export const ProjectSecretKeyModel = new Type<ProjectSecretKeyModel>("ProjectSecretKeyModel");
export interface ProjectSecretKeyModel extends Entities.ModelEntity {
  Type: "ProjectSecretKeyModel";
  oldKey: string;
  newKey: string;
}

export const ProtocolEmailRecipientsModel = new Type<ProtocolEmailRecipientsModel>("ProtocolEmailRecipientsModel");
export interface ProtocolEmailRecipientsModel extends Entities.ModelEntity {
  Type: "ProtocolEmailRecipientsModel";
  protocol: Entities.Lite<MeetingProtocolEntity>;
  emailTemplateType: MeetingProtocolEmailTemplateType;
  participants: Entities.MList<Project.ProjectEmailRecipientEmbedded>;
  stakeholders: Entities.MList<Project.ProjectEmailRecipientEmbedded>;
  accessToken: string;
}

export const ProtocolExcelImportModel = new Type<ProtocolExcelImportModel>("ProtocolExcelImportModel");
export interface ProtocolExcelImportModel extends Entities.ModelEntity {
  Type: "ProtocolExcelImportModel";
  file: Files.FileEmbedded;
  project: Entities.Lite<Project.ProjectEntity>;
  type: ProtocolTypeEntity;
}

export module ProtocolMessage {
  export const ShowOnlyActive = new MessageKey("ProtocolMessage", "ShowOnlyActive");
  export const ProtocolDetails = new MessageKey("ProtocolMessage", "ProtocolDetails");
  export const Following = new MessageKey("ProtocolMessage", "Following");
  export const AgendaDescription = new MessageKey("ProtocolMessage", "AgendaDescription");
  export const From = new MessageKey("ProtocolMessage", "From");
  export const To = new MessageKey("ProtocolMessage", "To");
  export const ExpandAgenda = new MessageKey("ProtocolMessage", "ExpandAgenda");
  export const DoYouWantToIncludeTheAgendaItemToo = new MessageKey("ProtocolMessage", "DoYouWantToIncludeTheAgendaItemToo");
  export const FixIndexes = new MessageKey("ProtocolMessage", "FixIndexes");
  export const AutoSortByAgendaIndex = new MessageKey("ProtocolMessage", "AutoSortByAgendaIndex");
  export const IsWatched = new MessageKey("ProtocolMessage", "IsWatched");
  export const IsAlreadyBeingWatched = new MessageKey("ProtocolMessage", "IsAlreadyBeingWatched");
  export const IsNotBeingWatched = new MessageKey("ProtocolMessage", "IsNotBeingWatched");
  export const ReportTemplate = new MessageKey("ProtocolMessage", "ReportTemplate");
  export const ThereIsNotAnyReportTemplateForProtocol = new MessageKey("ProtocolMessage", "ThereIsNotAnyReportTemplateForProtocol");
  export const ProtocolPointWithFollowers = new MessageKey("ProtocolMessage", "ProtocolPointWithFollowers");
  export const TheProtocolPointCanNotBeRemovedBecauseItHasFollowers = new MessageKey("ProtocolMessage", "TheProtocolPointCanNotBeRemovedBecauseItHasFollowers");
  export const ProjectConfluenceSettingIsNotConfigured = new MessageKey("ProtocolMessage", "ProjectConfluenceSettingIsNotConfigured");
  export const MigrateRelatedProtocol = new MessageKey("ProtocolMessage", "MigrateRelatedProtocol");
  export const MissedProjectMembers = new MessageKey("ProtocolMessage", "MissedProjectMembers");
  export const ThereAreSomeMissedProjectMembersDoYouWantToAddThemToDestinationProject = new MessageKey("ProtocolMessage", "ThereAreSomeMissedProjectMembersDoYouWantToAddThemToDestinationProject");
  export const AddMembers = new MessageKey("ProtocolMessage", "AddMembers");
  export const ImportFromOutlookEvent = new MessageKey("ProtocolMessage", "ImportFromOutlookEvent");
  export const PleaseFirstGenerateTheReportFile = new MessageKey("ProtocolMessage", "PleaseFirstGenerateTheReportFile");
  export const ProjectEmailTemplateIsNotConfigured = new MessageKey("ProtocolMessage", "ProjectEmailTemplateIsNotConfigured");
  export const MeetingProtocolEmailRecipients = new MessageKey("ProtocolMessage", "MeetingProtocolEmailRecipients");
  export const PleaseSelectTheEmailRecipientsFromParticipantsAndStakeholdersLists = new MessageKey("ProtocolMessage", "PleaseSelectTheEmailRecipientsFromParticipantsAndStakeholdersLists");
  export const SendEmails = new MessageKey("ProtocolMessage", "SendEmails");
  export const Participants = new MessageKey("ProtocolMessage", "Participants");
  export const Stakeholders = new MessageKey("ProtocolMessage", "Stakeholders");
  export const ThereIsNotAnyParticipantsOrStakeholdersForThisProtocol = new MessageKey("ProtocolMessage", "ThereIsNotAnyParticipantsOrStakeholdersForThisProtocol");
  export const CurrentUserEmailIsEmpty = new MessageKey("ProtocolMessage", "CurrentUserEmailIsEmpty");
  export const Date = new MessageKey("ProtocolMessage", "Date");
  export const Title = new MessageKey("ProtocolMessage", "Title");
  export const YouCanNotMigrateFromEncryptedProtocol = new MessageKey("ProtocolMessage", "YouCanNotMigrateFromEncryptedProtocol");
  export const YouCanNotMigrateToEncryptedProject = new MessageKey("ProtocolMessage", "YouCanNotMigrateToEncryptedProject");
  export const YouCanNotGenerateFileForEncryptedProtocol = new MessageKey("ProtocolMessage", "YouCanNotGenerateFileForEncryptedProtocol");
  export const ResponsibleName = new MessageKey("ProtocolMessage", "ResponsibleName");
  export const AllParticipants = new MessageKey("ProtocolMessage", "AllParticipants");
  export const The0IsNotDefinedAsInternalOrExternalProjectMember = new MessageKey("ProtocolMessage", "The0IsNotDefinedAsInternalOrExternalProjectMember");
  export const Import = new MessageKey("ProtocolMessage", "Import");
  export const DownloadTemplate = new MessageKey("ProtocolMessage", "DownloadTemplate");
  export const ExcelTemplateIsNotDefined = new MessageKey("ProtocolMessage", "ExcelTemplateIsNotDefined");
  export const ProtocolPointRisk = new MessageKey("ProtocolMessage", "ProtocolPointRisk");
  export const AutosavedSuccessfully0 = new MessageKey("ProtocolMessage", "AutosavedSuccessfully0");
  export const AutosavedWithErrors0PleaseSaveManuallyToDiscoverErrors = new MessageKey("ProtocolMessage", "AutosavedWithErrors0PleaseSaveManuallyToDiscoverErrors");
  export const ErrorWhenAutosaving0PleaseSaveManually = new MessageKey("ProtocolMessage", "ErrorWhenAutosaving0PleaseSaveManually");
  export const LastTime = new MessageKey("ProtocolMessage", "LastTime");
  export const At0 = new MessageKey("ProtocolMessage", "At0");
  export const ThisMeetingProtocolWasAutoSavedWithErrorsPleaseSaveTheEntityAndFixTheErrosIfAny = new MessageKey("ProtocolMessage", "ThisMeetingProtocolWasAutoSavedWithErrorsPleaseSaveTheEntityAndFixTheErrosIfAny");
  export const OpenLink = new MessageKey("ProtocolMessage", "OpenLink");
  export const DataEncryptionPassword = new MessageKey("ProtocolMessage", "DataEncryptionPassword");
  export const PleaseEnterYourDataEncryptionPassword = new MessageKey("ProtocolMessage", "PleaseEnterYourDataEncryptionPassword");
  export const IncorrectPassword = new MessageKey("ProtocolMessage", "IncorrectPassword");
  export const ThePasswordIsNotCorrectPleaseTryAgain = new MessageKey("ProtocolMessage", "ThePasswordIsNotCorrectPleaseTryAgain");
  export const RemovePasswordAndLockAgain = new MessageKey("ProtocolMessage", "RemovePasswordAndLockAgain");
  export const DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain = new MessageKey("ProtocolMessage", "DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain");
  export const YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedMeetingProtocols = new MessageKey("ProtocolMessage", "YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedMeetingProtocols");
  export const YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedMeetingProtocols = new MessageKey("ProtocolMessage", "YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedMeetingProtocols");
  export const ChangeEncryptionPassword = new MessageKey("ProtocolMessage", "ChangeEncryptionPassword");
  export const PleaseEnterCurrentEncryptionPassword = new MessageKey("ProtocolMessage", "PleaseEnterCurrentEncryptionPassword");
  export const CheckPassword = new MessageKey("ProtocolMessage", "CheckPassword");
  export const PasswordSuccessfullyChanged = new MessageKey("ProtocolMessage", "PasswordSuccessfullyChanged");
  export const AnErrorInChangePasswordProcessOccuredPleaseTryAgain = new MessageKey("ProtocolMessage", "AnErrorInChangePasswordProcessOccuredPleaseTryAgain");
  export const ProjectHasNotEncryptionPassword = new MessageKey("ProtocolMessage", "ProjectHasNotEncryptionPassword");
  export const MeetingProtocolTemplateNotFound = new MessageKey("ProtocolMessage", "MeetingProtocolTemplateNotFound");
  export const ProtocolPointIsOnlyVisibleForCreatorAndResponsible = new MessageKey("ProtocolMessage", "ProtocolPointIsOnlyVisibleForCreatorAndResponsible");
}

export module ProtocolPointAlert {
  export const ProtocolPointHasBeenModified : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.ProtocolPointHasBeenModified");
  export const FollowupProtocolPointHasBeenCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.FollowupProtocolPointHasBeenCreated");
  export const NewProtocolPointAssignedToYou : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.NewProtocolPointAssignedToYou");
  export const NoLongerAssignedToProtocolPoint : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.NoLongerAssignedToProtocolPoint");
}

export module ProtocolPointAlertMessage {
  export const YourWatchingProtocolPointHasBeenModified = new MessageKey("ProtocolPointAlertMessage", "YourWatchingProtocolPointHasBeenModified");
  export const FollowupProtocolPointForPreviousWatchingProtocolPointHasBeenCreated = new MessageKey("ProtocolPointAlertMessage", "FollowupProtocolPointForPreviousWatchingProtocolPointHasBeenCreated");
  export const YouHaveBeenAssignedToTarget = new MessageKey("ProtocolPointAlertMessage", "YouHaveBeenAssignedToTarget");
  export const YouAreNoLongerAssignedToTarget = new MessageKey("ProtocolPointAlertMessage", "YouAreNoLongerAssignedToTarget");
}

export const ProtocolPointDeadlineRange = new EnumType<ProtocolPointDeadlineRange>("ProtocolPointDeadlineRange");
export type ProtocolPointDeadlineRange =
  "Overdue" |
  "Today" |
  "NextDays" |
  "NextWeeks" |
  "Unscheduler";

export const ProtocolPointDecisionEntity = new Type<ProtocolPointDecisionEntity>("ProtocolPointDecision");
export interface ProtocolPointDecisionEntity extends Entities.Entity {
  Type: "ProtocolPointDecision";
  name: string;
}

export module ProtocolPointDecisionOperation {
  export const Save : Operations.ExecuteSymbol<ProtocolPointDecisionEntity> = registerSymbol("Operation", "ProtocolPointDecisionOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProtocolPointDecisionEntity> = registerSymbol("Operation", "ProtocolPointDecisionOperation.Delete");
}

export const ProtocolPointEntity = new Type<ProtocolPointEntity>("ProtocolPoint");
export interface ProtocolPointEntity extends Entities.Entity {
  Type: "ProtocolPoint";
  project: Entities.Lite<Project.ProjectEntity>;
  meetingProtocol: Entities.Lite<MeetingProtocolEntity> | null;
  pointType: Entities.Lite<ProtocolTypeEntity>;
  decision: Entities.Lite<ProtocolPointDecisionEntity> | null;
  date: string /*DateOnly*/;
  responsible: Entities.Lite<Project.IProjectMember> | null;
  isAll: boolean;
  agendaIndex: number;
  subIndex: number;
  description: string;
  type: ProtocolPointTypeEntity;
  deadline: string /*DateOnly*/ | null;
  doneOn: string /*DateOnly*/ | null;
  priority: number | null;
  print: boolean;
  state: ProtocolPointState;
  previous: Entities.Lite<ProtocolPointEntity> | null;
  order: number;
  confluence: boolean;
  milestone: Entities.Lite<MilestoneEntity> | null;
  attachment: Files.FilePathEmbedded | null;
  fileLocationLink: string | null;
  isPrivate: boolean;
  createdBy: Entities.Lite<Authorization.UserEntity> | null;
}

export const ProtocolPointFilterModel = new Type<ProtocolPointFilterModel>("ProtocolPointFilterModel");
export interface ProtocolPointFilterModel extends Entities.ModelEntity {
  Type: "ProtocolPointFilterModel";
  range: ProtocolPointDeadlineRange;
  onlyMyTask: boolean;
  onlyAllParticipantsTask: boolean;
}

export module ProtocolPointOperation {
  export const CreateProtocolPointFromProject : Operations.ConstructSymbol_From<ProtocolPointEntity, Project.ProjectEntity> = registerSymbol("Operation", "ProtocolPointOperation.CreateProtocolPointFromProject");
  export const CreateNextFromProtocolPoint : Operations.ConstructSymbol_From<ProtocolPointEntity, ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.CreateNextFromProtocolPoint");
  export const Save : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Save");
  export const MigrateToAnotherProject : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.MigrateToAnotherProject");
  export const Watch : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Watch");
  export const Unwatch : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Unwatch");
  export const Delete : Operations.DeleteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Delete");
}

export const ProtocolPointState = new EnumType<ProtocolPointState>("ProtocolPointState");
export type ProtocolPointState =
  "Open" |
  "InProgress" |
  "Done" |
  "OnHold";

export const ProtocolPointTypeEntity = new Type<ProtocolPointTypeEntity>("ProtocolPointType");
export interface ProtocolPointTypeEntity extends Entities.Entity {
  Type: "ProtocolPointType";
  name: string;
  abbreviation: string;
  isDefault: boolean;
  requiresDate: boolean;
}

export module ProtocolPointTypeOperation {
  export const Save : Operations.ExecuteSymbol<ProtocolPointTypeEntity> = registerSymbol("Operation", "ProtocolPointTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProtocolPointTypeEntity> = registerSymbol("Operation", "ProtocolPointTypeOperation.Delete");
}

export const ProtocolTypeEntity = new Type<ProtocolTypeEntity>("ProtocolType");
export interface ProtocolTypeEntity extends Entities.Entity {
  Type: "ProtocolType";
  name: string;
  forProtocolPoint: boolean;
}

export module ProtocolTypeOperation {
  export const Save : Operations.ExecuteSymbol<ProtocolTypeEntity> = registerSymbol("Operation", "ProtocolTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProtocolTypeEntity> = registerSymbol("Operation", "ProtocolTypeOperation.Delete");
}

export const PushConfluenceEmbedded = new Type<PushConfluenceEmbedded>("PushConfluenceEmbedded");
export interface PushConfluenceEmbedded extends Entities.EmbeddedEntity {
  Type: "PushConfluenceEmbedded";
  url: string;
  spaceKey: string;
  parentPageId: string;
}

export const WatchedProtocolPointEntity = new Type<WatchedProtocolPointEntity>("WatchedProtocolPoint");
export interface WatchedProtocolPointEntity extends Entities.Entity {
  Type: "WatchedProtocolPoint";
  protocolPoint: Entities.Lite<ProtocolPointEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
}

