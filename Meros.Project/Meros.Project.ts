//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'

export interface IDynamicTaskScript {
}

export const AccessTokenEntity = new Type<AccessTokenEntity>("AccessToken");
export interface AccessTokenEntity extends Entities.Entity {
  Type: "AccessToken";
  accessTokenType: AccessTokenTypeSymbol;
  project: Entities.Lite<ProjectEntity> | null;
  personalAccessToken: string;
  email: string | null;
}

export module AccessTokenOperation {
  export const Save : Operations.ExecuteSymbol<AccessTokenEntity> = registerSymbol("Operation", "AccessTokenOperation.Save");
  export const Delete : Operations.DeleteSymbol<AccessTokenEntity> = registerSymbol("Operation", "AccessTokenOperation.Delete");
}

export const AccessTokenTypeSymbol = new Type<AccessTokenTypeSymbol>("AccessTokenType");
export interface AccessTokenTypeSymbol extends Basics.Symbol {
  Type: "AccessTokenType";
}

export const CompanyEntity = new Type<CompanyEntity>("Company");
export interface CompanyEntity extends Entities.Entity {
  Type: "Company";
  name: string;
}

export module CompanyOperation {
  export const Save : Operations.ExecuteSymbol<CompanyEntity> = registerSymbol("Operation", "CompanyOperation.Save");
  export const Delete : Operations.DeleteSymbol<CompanyEntity> = registerSymbol("Operation", "CompanyOperation.Delete");
}

export const ExternalProjectMemberEntity = new Type<ExternalProjectMemberEntity>("ExternalProjectMember");
export interface ExternalProjectMemberEntity extends Entities.Entity, IProjectMember {
  Type: "ExternalProjectMember";
  project: Entities.Lite<ProjectEntity>;
  firstName: string;
  lastName: string;
  abbreviation: string;
  email: string | null;
  company: Entities.Lite<CompanyEntity>;
  position: Entities.Lite<ProjectPositionEntity>;
  implicitlyAddedAsParticipant: boolean;
  deleted: boolean;
}

export module ExternalProjectMemberOperation {
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<ExternalProjectMemberEntity, ExternalProjectMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<ExternalProjectMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExternalProjectMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.Delete");
}

export interface IProjectMember extends Entities.Entity {
  company: Entities.Lite<CompanyEntity> | null;
  abbreviation: string | null;
}

export const MissingMembersModel = new Type<MissingMembersModel>("MissingMembersModel");
export interface MissingMembersModel extends Entities.ModelEntity {
  Type: "MissingMembersModel";
  members: Entities.MList<Entities.Lite<ProjectMemberEntity>>;
  externalMembers: Entities.MList<Entities.Lite<ExternalProjectMemberEntity>>;
}

export const NotificationConfigEntity = new Type<NotificationConfigEntity>("NotificationConfig");
export interface NotificationConfigEntity extends Entities.Entity {
  Type: "NotificationConfig";
  user: Entities.Lite<Authorization.UserEntity>;
  receiveNotifications: boolean;
  target: Entities.Lite<Entities.Entity>;
}

export module NotificationConfigMessage {
  export const Activated = new MessageKey("NotificationConfigMessage", "Activated");
  export const Deactivated = new MessageKey("NotificationConfigMessage", "Deactivated");
  export const Overriden = new MessageKey("NotificationConfigMessage", "Overriden");
}

export module NotificationConfigOperation {
  export const Save : Operations.ExecuteSymbol<NotificationConfigEntity> = registerSymbol("Operation", "NotificationConfigOperation.Save");
  export const Delete : Operations.DeleteSymbol<NotificationConfigEntity> = registerSymbol("Operation", "NotificationConfigOperation.Delete");
}

export module OutlookEventSelectorMessage {
  export const OutlookEvents = new MessageKey("OutlookEventSelectorMessage", "OutlookEvents");
  export const PleaseSelectAnEvent = new MessageKey("OutlookEventSelectorMessage", "PleaseSelectAnEvent");
}

export const PlanningGroupEntity = new Type<PlanningGroupEntity>("PlanningGroup");
export interface PlanningGroupEntity extends Entities.Entity {
  Type: "PlanningGroup";
  name: string;
  projects: Entities.MList<Entities.Lite<ProjectEntity>>;
  users: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export module PlanningGroupOperation {
  export const Save : Operations.ExecuteSymbol<PlanningGroupEntity> = registerSymbol("Operation", "PlanningGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlanningGroupEntity> = registerSymbol("Operation", "PlanningGroupOperation.Delete");
}

export const ProjectAccessType = new EnumType<ProjectAccessType>("ProjectAccessType");
export type ProjectAccessType =
  "Read" |
  "Write" |
  "Admin";

export module ProjectAlert {
  export const AddedAsMemberOfProject : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.AddedAsMemberOfProject");
  export const RemovedAsMemberOfProject : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.RemovedAsMemberOfProject");
  export const NewProjectMember : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.NewProjectMember");
  export const ProjectMemberRemoved : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.ProjectMemberRemoved");
}

export module ProjectAlertMessage {
  export const YouHaveBeenAddedAsMemberOfTarget = new MessageKey("ProjectAlertMessage", "YouHaveBeenAddedAsMemberOfTarget");
  export const YouHaveBeenRemovedAsMemberOfTarget = new MessageKey("ProjectAlertMessage", "YouHaveBeenRemovedAsMemberOfTarget");
  export const _0HaveBeenAddedAsMemberOfTarget = new MessageKey("ProjectAlertMessage", "_0HaveBeenAddedAsMemberOfTarget");
  export const _0HaveBeenRemovedAsMemberOfTarget = new MessageKey("ProjectAlertMessage", "_0HaveBeenRemovedAsMemberOfTarget");
}

export const ProjectEmailRecipientEmbedded = new Type<ProjectEmailRecipientEmbedded>("ProjectEmailRecipientEmbedded");
export interface ProjectEmailRecipientEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectEmailRecipientEmbedded";
  name: string;
  email: string;
  selected: boolean;
  source: Entities.Lite<Entities.Entity>;
}

export const ProjectEntity = new Type<ProjectEntity>("Project");
export interface ProjectEntity extends Entities.Entity {
  Type: "Project";
  name: string;
  projectManager: Entities.Lite<Authorization.UserEntity> | null;
  description: string | null;
  state: ProjectState;
  plannedStartDate: string /*DateOnly*/ | null;
  plannedEndDate: string /*DateOnly*/ | null;
  averageDailyRate: number;
  enableEncryption: boolean;
  encryptedSecret: string | null;
  isInternalProject: boolean;
}

export const ProjectMemberEntity = new Type<ProjectMemberEntity>("ProjectMember");
export interface ProjectMemberEntity extends Entities.Entity, IProjectMember {
  Type: "ProjectMember";
  project: Entities.Lite<ProjectEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  abbreviation: string | null;
  company: Entities.Lite<CompanyEntity> | null;
  position: Entities.Lite<ProjectPositionEntity> | null;
  protocolAccess: ProtocolAccess;
  hasBillingAccess: boolean;
  projectAccess: ProjectAccessType;
  onlyForAccess: boolean;
  hideInMyProject: boolean;
  deleted: boolean;
  dontDeleteOnSync: boolean;
}

export module ProjectMemberOperation {
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<ProjectMemberEntity, ProjectMemberEntity> = registerSymbol("Operation", "ProjectMemberOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<ProjectMemberEntity> = registerSymbol("Operation", "ProjectMemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectMemberEntity> = registerSymbol("Operation", "ProjectMemberOperation.Delete");
}

export module ProjectMessage {
  export const Working = new MessageKey("ProjectMessage", "Working");
  export const Billing = new MessageKey("ProjectMessage", "Billing");
  export const MembersOf0AreImportedFrom1 = new MessageKey("ProjectMessage", "MembersOf0AreImportedFrom1");
  export const UsersWithProtocolAccess = new MessageKey("ProjectMessage", "UsersWithProtocolAccess");
  export const UsersWithProtocolAccessWrite = new MessageKey("ProjectMessage", "UsersWithProtocolAccessWrite");
  export const ControlsAccessToProMTModules = new MessageKey("ProjectMessage", "ControlsAccessToProMTModules");
  export const AreYouSureYouWantToArchiveTheProject0 = new MessageKey("ProjectMessage", "AreYouSureYouWantToArchiveTheProject0");
  export const InvolvedUsers = new MessageKey("ProjectMessage", "InvolvedUsers");
  export const SelectHowToRemoveTheProjectMember = new MessageKey("ProjectMessage", "SelectHowToRemoveTheProjectMember");
  export const OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling = new MessageKey("ProjectMessage", "OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling");
  export const TheProjectWontBeShownInYourBoardsListOrForPlanning = new MessageKey("ProjectMessage", "TheProjectWontBeShownInYourBoardsListOrForPlanning");
  export const BillingUsers = new MessageKey("ProjectMessage", "BillingUsers");
  export const AdminUsers = new MessageKey("ProjectMessage", "AdminUsers");
  export const OldISOReportOlderThan6Month = new MessageKey("ProjectMessage", "OldISOReportOlderThan6Month");
  export const ActiveProjects = new MessageKey("ProjectMessage", "ActiveProjects");
  export const ExternalProjectMembersForMeetingProtocols = new MessageKey("ProjectMessage", "ExternalProjectMembersForMeetingProtocols");
  export const _0DoesNotExistAsProjectMemberInThe1Project = new MessageKey("ProjectMessage", "_0DoesNotExistAsProjectMemberInThe1Project");
  export const _0DoesNotExistAsExternalProjectMemberInThe1Project = new MessageKey("ProjectMessage", "_0DoesNotExistAsExternalProjectMemberInThe1Project");
  export const MyProjects = new MessageKey("ProjectMessage", "MyProjects");
  export const ProjectProgressHistory = new MessageKey("ProjectMessage", "ProjectProgressHistory");
  export const ProjectDurationIsFrom0To1 = new MessageKey("ProjectMessage", "ProjectDurationIsFrom0To1");
  export const WorklogsWithOrderPosition = new MessageKey("ProjectMessage", "WorklogsWithOrderPosition");
  export const WorklogsWithoutOrderPosition = new MessageKey("ProjectMessage", "WorklogsWithoutOrderPosition");
  export const MeetingProtocols = new MessageKey("ProjectMessage", "MeetingProtocols");
  export const Stakeholders = new MessageKey("ProjectMessage", "Stakeholders");
  export const SelectAll = new MessageKey("ProjectMessage", "SelectAll");
  export const UnSelectAll = new MessageKey("ProjectMessage", "UnSelectAll");
  export const OnlyActive = new MessageKey("ProjectMessage", "OnlyActive");
  export const CurrentUserHasNotAnyAzureId = new MessageKey("ProjectMessage", "CurrentUserHasNotAnyAzureId");
  export const ThereIsNotAnyProjectStatusReportForThisProject = new MessageKey("ProjectMessage", "ThereIsNotAnyProjectStatusReportForThisProject");
  export const ThereIsNotAnyProjectStatusReportForThisProjectAndThisCustomer = new MessageKey("ProjectMessage", "ThereIsNotAnyProjectStatusReportForThisProjectAndThisCustomer");
  export const CurrentUserEmailIsEmpty = new MessageKey("ProjectMessage", "CurrentUserEmailIsEmpty");
  export const ProjectSplitSuccesfullyExecuted = new MessageKey("ProjectMessage", "ProjectSplitSuccesfullyExecuted");
  export const AllTheSelectedEntitiesHaveBeenSucesfullyMigrated = new MessageKey("ProjectMessage", "AllTheSelectedEntitiesHaveBeenSucesfullyMigrated");
  export const DoYouWantToOpenTheTargetProject0 = new MessageKey("ProjectMessage", "DoYouWantToOpenTheTargetProject0");
  export const Options = new MessageKey("ProjectMessage", "Options");
  export const AccessControl = new MessageKey("ProjectMessage", "AccessControl");
  export const OnlyForMe = new MessageKey("ProjectMessage", "OnlyForMe");
  export const ReportTemplate = new MessageKey("ProjectMessage", "ReportTemplate");
  export const ProjectEncrypted = new MessageKey("ProjectMessage", "ProjectEncrypted");
  export const DataEncryptionPassword = new MessageKey("ProjectMessage", "DataEncryptionPassword");
  export const PleaseEnterYourDataEncryptionPassword = new MessageKey("ProjectMessage", "PleaseEnterYourDataEncryptionPassword");
  export const IncorrectPassword = new MessageKey("ProjectMessage", "IncorrectPassword");
  export const ThePasswordIsNotCorrectPleaseTryAgain = new MessageKey("ProjectMessage", "ThePasswordIsNotCorrectPleaseTryAgain");
  export const RemovePasswordAndLockAgain = new MessageKey("ProjectMessage", "RemovePasswordAndLockAgain");
  export const UnlockEncryptedContent = new MessageKey("ProjectMessage", "UnlockEncryptedContent");
  export const DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain = new MessageKey("ProjectMessage", "DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain");
  export const YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedEntities = new MessageKey("ProjectMessage", "YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedEntities");
  export const YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedEntities = new MessageKey("ProjectMessage", "YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedEntities");
  export const ChangeEncryptionPassword = new MessageKey("ProjectMessage", "ChangeEncryptionPassword");
  export const PleaseEnterCurrentEncryptionPassword = new MessageKey("ProjectMessage", "PleaseEnterCurrentEncryptionPassword");
  export const CheckPassword = new MessageKey("ProjectMessage", "CheckPassword");
  export const PasswordSuccessfullyChanged = new MessageKey("ProjectMessage", "PasswordSuccessfullyChanged");
  export const AnErrorInChangePasswordProcessOccuredPleaseTryAgain = new MessageKey("ProjectMessage", "AnErrorInChangePasswordProcessOccuredPleaseTryAgain");
  export const ProjectHasNotEncryptionPassword = new MessageKey("ProjectMessage", "ProjectHasNotEncryptionPassword");
  export const ThisPasswordIsNoLongerValid = new MessageKey("ProjectMessage", "ThisPasswordIsNoLongerValid");
  export const Planning = new MessageKey("ProjectMessage", "Planning");
  export const Execution = new MessageKey("ProjectMessage", "Execution");
  export const Configuration = new MessageKey("ProjectMessage", "Configuration");
}

export module ProjectOperation {
  export const Archive : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Archive");
  export const Reactivate : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Reactivate");
  export const Save : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Delete");
}

export module ProjectPermission {
  export const CanCreateProject : Basics.PermissionSymbol = registerSymbol("Permission", "ProjectPermission.CanCreateProject");
}

export const ProjectPhase = new EnumType<ProjectPhase>("ProjectPhase");
export type ProjectPhase =
  "Planning" |
  "Execution" |
  "Billing" |
  "Configuration";

export const ProjectPositionEntity = new Type<ProjectPositionEntity>("ProjectPosition");
export interface ProjectPositionEntity extends Entities.Entity {
  Type: "ProjectPosition";
  name: string;
}

export module ProjectPositionOperation {
  export const Save : Operations.ExecuteSymbol<ProjectPositionEntity> = registerSymbol("Operation", "ProjectPositionOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectPositionEntity> = registerSymbol("Operation", "ProjectPositionOperation.Delete");
}

export const ProjectProgressType = new EnumType<ProjectProgressType>("ProjectProgressType");
export type ProjectProgressType =
  "Ok" |
  "Warning" |
  "Danger";

export const ProjectState = new EnumType<ProjectState>("ProjectState");
export type ProjectState =
  "Active" |
  "Archived";

export const ProtocolAccess = new EnumType<ProtocolAccess>("ProtocolAccess");
export type ProtocolAccess =
  "Read" |
  "Write" |
  "None";

export const RemoveProjectFromUser = new EnumType<RemoveProjectFromUser>("RemoveProjectFromUser");
export type RemoveProjectFromUser =
  "DeleteProjectMember" |
  "HideProjectForPlanningOnly";

export const StakeholderEmailRecipientsModel = new Type<StakeholderEmailRecipientsModel>("StakeholderEmailRecipientsModel");
export interface StakeholderEmailRecipientsModel extends Entities.ModelEntity {
  Type: "StakeholderEmailRecipientsModel";
  project: Entities.Lite<ProjectEntity>;
  stakeholders: Entities.MList<ProjectEmailRecipientEmbedded>;
  accessToken: string;
}

export const UserProjectMixin = new Type<UserProjectMixin>("UserProjectMixin");
export interface UserProjectMixin extends Entities.MixinEntity {
  Type: "UserProjectMixin";
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  personnelNumber: string | null;
  principalForNotification: Entities.Lite<Authorization.UserEntity> | null;
}

