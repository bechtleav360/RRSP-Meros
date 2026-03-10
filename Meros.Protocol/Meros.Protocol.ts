//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Templates from '../../Framework/Extensions/Signum.Mailing/Signum.Mailing.Templates'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Rules from '../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'

import { FilterOption } from '@framework/Search';

export interface ProtocolPointFilterModel {
   extraFilterOptions: FilterOption[];
}

export interface ProtocolPointEntity {
  saving?: Promise<void> | "saved" | "error";
}

export const AgendaPointEmbedded: Type<AgendaPointEmbedded> = new Type<AgendaPointEmbedded>("AgendaPointEmbedded");
export interface AgendaPointEmbedded extends Entities.EmbeddedEntity {
  Type: "AgendaPointEmbedded";
  index: number;
  description: string;
}

export const DomainProtocolMixin: Type<DomainProtocolMixin> = new Type<DomainProtocolMixin>("DomainProtocolMixin");
export interface DomainProtocolMixin extends Entities.MixinEntity {
  Type: "DomainProtocolMixin";
  emailTemplate: ProjectEmailTemplateEmbedded | null;
}

export const MeetingProtocolEmailTemplateType: EnumType<MeetingProtocolEmailTemplateType> = new EnumType<MeetingProtocolEmailTemplateType>("MeetingProtocolEmailTemplateType");
export type MeetingProtocolEmailTemplateType =
  "Internal" |
  "External";

export const MeetingProtocolEntity: Type<MeetingProtocolEntity> = new Type<MeetingProtocolEntity>("MeetingProtocol");
export interface MeetingProtocolEntity extends Entities.Entity {
  Type: "MeetingProtocol";
  previous: Entities.Lite<MeetingProtocolEntity> | null;
  creationDate: string /*DateTime*/;
  domain: Entities.Lite<Project.IDomainEntity>;
  customer: Entities.Lite<Entities.Entity> | null;
  title: string | null;
  meetingType: MeetingTypeEntity;
  index: number | null;
  date: string /*DateOnly*/;
  startTime: string /*TimeOnly*/ | null;
  endTime: string /*TimeOnly*/ | null;
  version: string;
  attachments: Entities.MList<Files.FilePathEmbedded>;
  participants: Entities.MList<ParticipantEmbedded>;
  agenda: Entities.MList<AgendaPointEmbedded>;
  generatedFile: Files.FilePathEmbedded | null;
  confluenceId: number | null;
  isConfidential: boolean;
}

export namespace MeetingProtocolFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "MeetingProtocolFileType.ReportFile");
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "MeetingProtocolFileType.Attachment");
}

export namespace MeetingProtocolOperation {
  export const CreateMeetingProtocolFromProject : Operations.ConstructSymbol_From<MeetingProtocolEntity, Project.IDomainEntity> = registerSymbol("Operation", "MeetingProtocolOperation.CreateMeetingProtocolFromProject");
  export const CreateNextFromMeetingProtocol : Operations.ConstructSymbol_From<MeetingProtocolEntity, MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.CreateNextFromMeetingProtocol");
  export const MigrateToAnotherProject : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.MigrateToAnotherProject");
  export const Save : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.Save");
  export const Generate : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.Generate");
  export const SendEmail : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.SendEmail");
  export const FixIndexes : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.FixIndexes");
  export const ImportFromExcel : Operations.ExecuteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.ImportFromExcel");
  export const Delete : Operations.DeleteSymbol<MeetingProtocolEntity> = registerSymbol("Operation", "MeetingProtocolOperation.Delete");
}

export const MeetingTypeEntity: Type<MeetingTypeEntity> = new Type<MeetingTypeEntity>("MeetingType");
export interface MeetingTypeEntity extends Entities.Entity {
  Type: "MeetingType";
  name: string;
  forProtocolPoint: boolean;
}

export const MilestoneEntity: Type<MilestoneEntity> = new Type<MilestoneEntity>("Milestone");
export interface MilestoneEntity extends Entities.Entity {
  Type: "Milestone";
  domain: Entities.Lite<Project.IDomainEntity>;
  name: string;
  targetDate: string /*DateOnly*/ | null;
  description: string | null;
  order: number;
  progress: number;
}

export namespace MilestoneMessage {
  export const AccomplishedMilestones: MessageKey = new MessageKey("MilestoneMessage", "AccomplishedMilestones");
  export const AllAccomplishedMilestones: MessageKey = new MessageKey("MilestoneMessage", "AllAccomplishedMilestones");
  export const MilestonesProgress: MessageKey = new MessageKey("MilestoneMessage", "MilestonesProgress");
  export const AllMilestonesProgress: MessageKey = new MessageKey("MilestoneMessage", "AllMilestonesProgress");
  export const ProgressIsReferencingTheAssociatedMilestones: MessageKey = new MessageKey("MilestoneMessage", "ProgressIsReferencingTheAssociatedMilestones");
}

export namespace MilestoneOperation {
  export const Save : Operations.ExecuteSymbol<MilestoneEntity> = registerSymbol("Operation", "MilestoneOperation.Save");
  export const Delete : Operations.DeleteSymbol<MilestoneEntity> = registerSymbol("Operation", "MilestoneOperation.Delete");
}

export const ParticipantEmbedded: Type<ParticipantEmbedded> = new Type<ParticipantEmbedded>("ParticipantEmbedded");
export interface ParticipantEmbedded extends Entities.EmbeddedEntity {
  Type: "ParticipantEmbedded";
  member: Project.IDomainMember;
  position: Entities.Lite<Project.MemberPositionEntity>;
  state: ParticupantState | null;
}

export const ParticupantState: EnumType<ParticupantState> = new EnumType<ParticupantState>("ParticupantState");
export type ParticupantState =
  "Present" |
  "Notified";

export const ProjectCompanyEntity: Type<ProjectCompanyEntity> = new Type<ProjectCompanyEntity>("ProjectCompany");
export interface ProjectCompanyEntity extends Entities.Entity {
  Type: "ProjectCompany";
  name: string;
  project: Entities.Lite<Project.ProjectEntity>;
}

export namespace ProjectCompanyOperation {
  export const Save : Operations.ExecuteSymbol<ProjectCompanyEntity> = registerSymbol("Operation", "ProjectCompanyOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectCompanyEntity> = registerSymbol("Operation", "ProjectCompanyOperation.Delete");
}

export const ProjectEmailTemplateEmbedded: Type<ProjectEmailTemplateEmbedded> = new Type<ProjectEmailTemplateEmbedded>("ProjectEmailTemplateEmbedded");
export interface ProjectEmailTemplateEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectEmailTemplateEmbedded";
  meetingProtocolInternalEmailTemplate: Entities.Lite<Templates.EmailTemplateEntity>;
  meetingProtocolExternalEmailTemplate: Entities.Lite<Templates.EmailTemplateEntity>;
}

export namespace ProjectProtocolOperation {
  export const ChangeEncryptionPassword : Operations.ExecuteSymbol<Project.ProjectEntity> = registerSymbol("Operation", "ProjectProtocolOperation.ChangeEncryptionPassword");
}

export const ProjectSecretKeyModel: Type<ProjectSecretKeyModel> = new Type<ProjectSecretKeyModel>("ProjectSecretKeyModel");
export interface ProjectSecretKeyModel extends Entities.ModelEntity {
  Type: "ProjectSecretKeyModel";
  oldKey: string;
  newKey: string;
}

export namespace ProtocolCondition {
  export const Confidential : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "ProtocolCondition.Confidential");
  export const Private : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "ProtocolCondition.Private");
}

export const ProtocolEmailRecipientsModel: Type<ProtocolEmailRecipientsModel> = new Type<ProtocolEmailRecipientsModel>("ProtocolEmailRecipientsModel");
export interface ProtocolEmailRecipientsModel extends Entities.ModelEntity {
  Type: "ProtocolEmailRecipientsModel";
  protocol: Entities.Lite<MeetingProtocolEntity>;
  emailTemplateType: MeetingProtocolEmailTemplateType;
  participants: Entities.MList<Project.ProjectEmailRecipientEmbedded>;
  stakeholders: Entities.MList<Project.ProjectEmailRecipientEmbedded>;
  accessToken: string;
  text: string | null;
}

export const ProtocolExcelImportModel: Type<ProtocolExcelImportModel> = new Type<ProtocolExcelImportModel>("ProtocolExcelImportModel");
export interface ProtocolExcelImportModel extends Entities.ModelEntity {
  Type: "ProtocolExcelImportModel";
  file: Files.FileEmbedded;
  project: Entities.Lite<Project.ProjectEntity>;
  type: MeetingTypeEntity;
}

export namespace ProtocolMessage {
  export const ShowOnlyActive: MessageKey = new MessageKey("ProtocolMessage", "ShowOnlyActive");
  export const ProtocolDetails: MessageKey = new MessageKey("ProtocolMessage", "ProtocolDetails");
  export const Following: MessageKey = new MessageKey("ProtocolMessage", "Following");
  export const AgendaDescription: MessageKey = new MessageKey("ProtocolMessage", "AgendaDescription");
  export const From: MessageKey = new MessageKey("ProtocolMessage", "From");
  export const To: MessageKey = new MessageKey("ProtocolMessage", "To");
  export const ExpandAgenda: MessageKey = new MessageKey("ProtocolMessage", "ExpandAgenda");
  export const DoYouWantToIncludeTheAgendaItemToo: MessageKey = new MessageKey("ProtocolMessage", "DoYouWantToIncludeTheAgendaItemToo");
  export const FixIndexes: MessageKey = new MessageKey("ProtocolMessage", "FixIndexes");
  export const AutoSortByAgendaIndex: MessageKey = new MessageKey("ProtocolMessage", "AutoSortByAgendaIndex");
  export const IsWatched: MessageKey = new MessageKey("ProtocolMessage", "IsWatched");
  export const IsAlreadyBeingWatched: MessageKey = new MessageKey("ProtocolMessage", "IsAlreadyBeingWatched");
  export const IsNotBeingWatched: MessageKey = new MessageKey("ProtocolMessage", "IsNotBeingWatched");
  export const ReportTemplate: MessageKey = new MessageKey("ProtocolMessage", "ReportTemplate");
  export const ThereIsNotAnyReportTemplateForProtocol: MessageKey = new MessageKey("ProtocolMessage", "ThereIsNotAnyReportTemplateForProtocol");
  export const ProtocolPointWithFollowers: MessageKey = new MessageKey("ProtocolMessage", "ProtocolPointWithFollowers");
  export const TheProtocolPointCanNotBeRemovedBecauseItHasFollowers: MessageKey = new MessageKey("ProtocolMessage", "TheProtocolPointCanNotBeRemovedBecauseItHasFollowers");
  export const ProjectConfluenceSettingIsNotConfigured: MessageKey = new MessageKey("ProtocolMessage", "ProjectConfluenceSettingIsNotConfigured");
  export const MigrateRelatedProtocol: MessageKey = new MessageKey("ProtocolMessage", "MigrateRelatedProtocol");
  export const MissedProjectMembers: MessageKey = new MessageKey("ProtocolMessage", "MissedProjectMembers");
  export const ThereAreSomeMissedProjectMembersDoYouWantToAddThemToDestinationProject: MessageKey = new MessageKey("ProtocolMessage", "ThereAreSomeMissedProjectMembersDoYouWantToAddThemToDestinationProject");
  export const AddMembers: MessageKey = new MessageKey("ProtocolMessage", "AddMembers");
  export const ImportFromOutlookEvent: MessageKey = new MessageKey("ProtocolMessage", "ImportFromOutlookEvent");
  export const PleaseFirstGenerateTheReportFile: MessageKey = new MessageKey("ProtocolMessage", "PleaseFirstGenerateTheReportFile");
  export const DomainEmailTemplateIsNotConfigured: MessageKey = new MessageKey("ProtocolMessage", "DomainEmailTemplateIsNotConfigured");
  export const MeetingProtocolEmailRecipients: MessageKey = new MessageKey("ProtocolMessage", "MeetingProtocolEmailRecipients");
  export const PleaseSelectTheEmailRecipientsFromParticipantsAndStakeholdersLists: MessageKey = new MessageKey("ProtocolMessage", "PleaseSelectTheEmailRecipientsFromParticipantsAndStakeholdersLists");
  export const SendEmails: MessageKey = new MessageKey("ProtocolMessage", "SendEmails");
  export const Participants: MessageKey = new MessageKey("ProtocolMessage", "Participants");
  export const Stakeholders: MessageKey = new MessageKey("ProtocolMessage", "Stakeholders");
  export const ThereIsNotAnyParticipantsOrStakeholdersForThisProtocol: MessageKey = new MessageKey("ProtocolMessage", "ThereIsNotAnyParticipantsOrStakeholdersForThisProtocol");
  export const CurrentUserEmailIsEmpty: MessageKey = new MessageKey("ProtocolMessage", "CurrentUserEmailIsEmpty");
  export const Date: MessageKey = new MessageKey("ProtocolMessage", "Date");
  export const Title: MessageKey = new MessageKey("ProtocolMessage", "Title");
  export const YouCanNotMigrateFromEncryptedProtocol: MessageKey = new MessageKey("ProtocolMessage", "YouCanNotMigrateFromEncryptedProtocol");
  export const YouCanNotMigrateToEncryptedProject: MessageKey = new MessageKey("ProtocolMessage", "YouCanNotMigrateToEncryptedProject");
  export const YouCanNotGenerateFileForEncryptedProtocol: MessageKey = new MessageKey("ProtocolMessage", "YouCanNotGenerateFileForEncryptedProtocol");
  export const ResponsibleName: MessageKey = new MessageKey("ProtocolMessage", "ResponsibleName");
  export const AllParticipants: MessageKey = new MessageKey("ProtocolMessage", "AllParticipants");
  export const The0IsNotDefinedAsInternalOrExternalProjectMember: MessageKey = new MessageKey("ProtocolMessage", "The0IsNotDefinedAsInternalOrExternalProjectMember");
  export const Import: MessageKey = new MessageKey("ProtocolMessage", "Import");
  export const DownloadTemplate: MessageKey = new MessageKey("ProtocolMessage", "DownloadTemplate");
  export const ExcelTemplateIsNotDefined: MessageKey = new MessageKey("ProtocolMessage", "ExcelTemplateIsNotDefined");
  export const ProtocolPointRisk: MessageKey = new MessageKey("ProtocolMessage", "ProtocolPointRisk");
  export const AutosavedSuccessfully0: MessageKey = new MessageKey("ProtocolMessage", "AutosavedSuccessfully0");
  export const AutosavedWithErrors0PleaseSaveManuallyToDiscoverErrors: MessageKey = new MessageKey("ProtocolMessage", "AutosavedWithErrors0PleaseSaveManuallyToDiscoverErrors");
  export const ErrorWhenAutosaving0PleaseSaveManually: MessageKey = new MessageKey("ProtocolMessage", "ErrorWhenAutosaving0PleaseSaveManually");
  export const LastTime: MessageKey = new MessageKey("ProtocolMessage", "LastTime");
  export const At0: MessageKey = new MessageKey("ProtocolMessage", "At0");
  export const ThisMeetingProtocolWasAutoSavedWithErrorsPleaseSaveTheEntityAndFixTheErrosIfAny: MessageKey = new MessageKey("ProtocolMessage", "ThisMeetingProtocolWasAutoSavedWithErrorsPleaseSaveTheEntityAndFixTheErrosIfAny");
  export const OpenLink: MessageKey = new MessageKey("ProtocolMessage", "OpenLink");
  export const MeetingProtocolTemplateNotFound: MessageKey = new MessageKey("ProtocolMessage", "MeetingProtocolTemplateNotFound");
  export const ProtocolPointIsOnlyVisibleForCreatorAndResponsible: MessageKey = new MessageKey("ProtocolMessage", "ProtocolPointIsOnlyVisibleForCreatorAndResponsible");
  export const EmailText: MessageKey = new MessageKey("ProtocolMessage", "EmailText");
  export const EditEmailText: MessageKey = new MessageKey("ProtocolMessage", "EditEmailText");
  export const AllActiveProtocolPointsHaveFollowing: MessageKey = new MessageKey("ProtocolMessage", "AllActiveProtocolPointsHaveFollowing");
  export const TheMeetingProtocol0IsFollowingThisMeetingProtocol: MessageKey = new MessageKey("ProtocolMessage", "TheMeetingProtocol0IsFollowingThisMeetingProtocol");
  export const DoYouWantToCreateAFollowUpMeetingProtocol: MessageKey = new MessageKey("ProtocolMessage", "DoYouWantToCreateAFollowUpMeetingProtocol");
  export const ThereIsAMeetingProtocolWithThisTypeAndCustomer: MessageKey = new MessageKey("ProtocolMessage", "ThereIsAMeetingProtocolWithThisTypeAndCustomer");
  export const UsersWithProtocolAccess: MessageKey = new MessageKey("ProtocolMessage", "UsersWithProtocolAccess");
  export const UsersWithProtocolAccessWrite: MessageKey = new MessageKey("ProtocolMessage", "UsersWithProtocolAccessWrite");
  export const OpenProtocolPoints: MessageKey = new MessageKey("ProtocolMessage", "OpenProtocolPoints");
  export const Milestone: MessageKey = new MessageKey("ProtocolMessage", "Milestone");
  export const MeetingTypeSelector: MessageKey = new MessageKey("ProtocolMessage", "MeetingTypeSelector");
}

export const ProtocolModel: Type<ProtocolModel> = new Type<ProtocolModel>("ProtocolModel");
export interface ProtocolModel extends Entities.ModelEntity {
  Type: "ProtocolModel";
  protocolPoints: Entities.MList<ProtocolPointEntity>;
}

export namespace ProtocolPointAlert {
  export const ProtocolPointHasBeenModified : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.ProtocolPointHasBeenModified");
  export const ProtocolPointHasBeenDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.ProtocolPointHasBeenDeleted");
  export const FollowupProtocolPointHasBeenCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.FollowupProtocolPointHasBeenCreated");
  export const NewProtocolPointAssignedToYou : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.NewProtocolPointAssignedToYou");
  export const NoLongerAssignedToProtocolPoint : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProtocolPointAlert.NoLongerAssignedToProtocolPoint");
}

export namespace ProtocolPointAlertMessage {
  export const YourWatchingProtocolPointHasBeenModified: MessageKey = new MessageKey("ProtocolPointAlertMessage", "YourWatchingProtocolPointHasBeenModified");
  export const YourWatchingProtocolPointHasBeenDeleted: MessageKey = new MessageKey("ProtocolPointAlertMessage", "YourWatchingProtocolPointHasBeenDeleted");
  export const FollowupProtocolPointForPreviousWatchingProtocolPointHasBeenCreated: MessageKey = new MessageKey("ProtocolPointAlertMessage", "FollowupProtocolPointForPreviousWatchingProtocolPointHasBeenCreated");
  export const YouHaveBeenAssignedToTarget: MessageKey = new MessageKey("ProtocolPointAlertMessage", "YouHaveBeenAssignedToTarget");
  export const YouAreNoLongerAssignedToTarget: MessageKey = new MessageKey("ProtocolPointAlertMessage", "YouAreNoLongerAssignedToTarget");
}

export const ProtocolPointDeadlineRange: EnumType<ProtocolPointDeadlineRange> = new EnumType<ProtocolPointDeadlineRange>("ProtocolPointDeadlineRange");
export type ProtocolPointDeadlineRange =
  "Overdue" |
  "Today" |
  "NextDays" |
  "NextWeeks" |
  "Unscheduler";

export const ProtocolPointDecisionEntity: Type<ProtocolPointDecisionEntity> = new Type<ProtocolPointDecisionEntity>("ProtocolPointDecision");
export interface ProtocolPointDecisionEntity extends Entities.Entity {
  Type: "ProtocolPointDecision";
  name: string;
}

export namespace ProtocolPointDecisionOperation {
  export const Save : Operations.ExecuteSymbol<ProtocolPointDecisionEntity> = registerSymbol("Operation", "ProtocolPointDecisionOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProtocolPointDecisionEntity> = registerSymbol("Operation", "ProtocolPointDecisionOperation.Delete");
}

export const ProtocolPointEntity: Type<ProtocolPointEntity> = new Type<ProtocolPointEntity>("ProtocolPoint");
export interface ProtocolPointEntity extends Entities.Entity, Project.ICreateTaskEntity {
  Type: "ProtocolPoint";
  domain: Entities.Lite<Project.IDomainEntity>;
  meetingProtocol: Entities.Lite<MeetingProtocolEntity> | null;
  meetingType: Entities.Lite<MeetingTypeEntity>;
  decision: Entities.Lite<ProtocolPointDecisionEntity> | null;
  date: string /*DateOnly*/;
  responsible: Entities.Lite<Project.IDomainMember> | null;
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
  chainId: string /*Guid*/;
  confluence: boolean;
  milestone: Entities.Lite<MilestoneEntity> | null;
  attachment: Files.FilePathEmbedded | null;
  fileLocationLink: string | null;
  isPrivate: boolean;
  createdBy: Entities.Lite<Authorization.UserEntity> | null;
}

export const ProtocolPointFilterModel: Type<ProtocolPointFilterModel> = new Type<ProtocolPointFilterModel>("ProtocolPointFilterModel");
export interface ProtocolPointFilterModel extends Entities.ModelEntity {
  Type: "ProtocolPointFilterModel";
  range: ProtocolPointDeadlineRange;
  onlyMyTask: boolean;
  onlyAllParticipantsTask: boolean;
}

export const ProtocolPointMoveModel: Type<ProtocolPointMoveModel> = new Type<ProtocolPointMoveModel>("ProtocolPointMoveModel");
export interface ProtocolPointMoveModel extends Entities.ModelEntity {
  Type: "ProtocolPointMoveModel";
  oldIndex: number;
  newIndex: number;
}

export namespace ProtocolPointOperation {
  export const CreateProtocolPointFromMeetingProtocol : Operations.ConstructSymbol_From<ProtocolPointEntity, MeetingProtocolEntity> = registerSymbol("Operation", "ProtocolPointOperation.CreateProtocolPointFromMeetingProtocol");
  export const CreateProtocolPointFromProject : Operations.ConstructSymbol_From<ProtocolPointEntity, Project.IDomainEntity> = registerSymbol("Operation", "ProtocolPointOperation.CreateProtocolPointFromProject");
  export const CreateNextFromProtocolPoint : Operations.ConstructSymbol_From<ProtocolPointEntity, ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.CreateNextFromProtocolPoint");
  export const Save : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Save");
  export const Move : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Move");
  export const MigrateToAnotherProject : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.MigrateToAnotherProject");
  export const Watch : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Watch");
  export const Unwatch : Operations.ExecuteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Unwatch");
  export const Delete : Operations.DeleteSymbol<ProtocolPointEntity> = registerSymbol("Operation", "ProtocolPointOperation.Delete");
}

export const ProtocolPointState: EnumType<ProtocolPointState> = new EnumType<ProtocolPointState>("ProtocolPointState");
export type ProtocolPointState =
  "Open" |
  "InProgress" |
  "Done" |
  "OnHold";

export const ProtocolPointTypeEntity: Type<ProtocolPointTypeEntity> = new Type<ProtocolPointTypeEntity>("ProtocolPointType");
export interface ProtocolPointTypeEntity extends Entities.Entity {
  Type: "ProtocolPointType";
  name: string;
  abbreviation: string;
  isDefault: boolean;
  requiresDate: boolean;
}

export namespace ProtocolPointTypeOperation {
  export const Save : Operations.ExecuteSymbol<ProtocolPointTypeEntity> = registerSymbol("Operation", "ProtocolPointTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProtocolPointTypeEntity> = registerSymbol("Operation", "ProtocolPointTypeOperation.Delete");
}

export const ProtocolTemplateEntity: Type<ProtocolTemplateEntity> = new Type<ProtocolTemplateEntity>("ProtocolTemplate");
export interface ProtocolTemplateEntity extends Entities.Entity {
  Type: "ProtocolTemplate";
  domain: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Entities.Entity> | null;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ProtocolTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProtocolTemplateEntity> = registerSymbol("Operation", "ProtocolTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProtocolTemplateEntity> = registerSymbol("Operation", "ProtocolTemplateOperation.Delete");
}

export namespace ProtocolTypeOperation {
  export const Save : Operations.ExecuteSymbol<MeetingTypeEntity> = registerSymbol("Operation", "ProtocolTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<MeetingTypeEntity> = registerSymbol("Operation", "ProtocolTypeOperation.Delete");
}

export const WatchedProtocolPointEntity: Type<WatchedProtocolPointEntity> = new Type<WatchedProtocolPointEntity>("WatchedProtocolPoint");
export interface WatchedProtocolPointEntity extends Entities.Entity {
  Type: "WatchedProtocolPoint";
  protocolPoint: Entities.Lite<ProtocolPointEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
}

