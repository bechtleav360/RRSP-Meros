//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Orders from './Orders/Meros.Project.Orders'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'

export interface IDynamicTaskScript {}

export const AccessTokenEntity: Type<AccessTokenEntity> = new Type<AccessTokenEntity>("AccessToken");
export interface AccessTokenEntity extends Entities.Entity {
  Type: "AccessToken";
  accessTokenType: AccessTokenTypeSymbol;
  project: Entities.Lite<ProjectEntity> | null;
  personalAccessToken: string;
  email: string | null;
}

export namespace AccessTokenOperation {
  export const Save : Operations.ExecuteSymbol<AccessTokenEntity> = registerSymbol("Operation", "AccessTokenOperation.Save");
  export const Delete : Operations.DeleteSymbol<AccessTokenEntity> = registerSymbol("Operation", "AccessTokenOperation.Delete");
}

export const AccessTokenTypeSymbol: Type<AccessTokenTypeSymbol> = new Type<AccessTokenTypeSymbol>("AccessTokenType");
export interface AccessTokenTypeSymbol extends Basics.Symbol {
  Type: "AccessTokenType";
}

export const CompanyEntity: Type<CompanyEntity> = new Type<CompanyEntity>("Company");
export interface CompanyEntity extends Entities.Entity {
  Type: "Company";
  name: string;
}

export namespace CompanyOperation {
  export const Save : Operations.ExecuteSymbol<CompanyEntity> = registerSymbol("Operation", "CompanyOperation.Save");
  export const Delete : Operations.DeleteSymbol<CompanyEntity> = registerSymbol("Operation", "CompanyOperation.Delete");
}

export const ExternalProjectMemberEntity: Type<ExternalProjectMemberEntity> = new Type<ExternalProjectMemberEntity>("ExternalProjectMember");
export interface ExternalProjectMemberEntity extends Entities.Entity, IProjectMember {
  Type: "ExternalProjectMember";
  project: Entities.Lite<Entities.Entity>;
  firstName: string;
  lastName: string;
  abbreviation: string;
  email: string | null;
  company: Entities.Lite<CompanyEntity>;
  position: Entities.Lite<ProjectPositionEntity>;
  implicitlyAddedAsParticipant: boolean;
  deleted: boolean;
}

export namespace ExternalProjectMemberOperation {
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<ExternalProjectMemberEntity, ExternalProjectMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<ExternalProjectMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExternalProjectMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.Delete");
}

export interface IProject extends Entities.Entity {
  averageDailyRate: number;
}

export interface IProjectMember extends Entities.Entity {
  company: Entities.Lite<CompanyEntity> | null;
  abbreviation: string | null;
}

export const MissingMembersModel: Type<MissingMembersModel> = new Type<MissingMembersModel>("MissingMembersModel");
export interface MissingMembersModel extends Entities.ModelEntity {
  Type: "MissingMembersModel";
  members: Entities.MList<Entities.Lite<ProjectMemberEntity>>;
  externalMembers: Entities.MList<Entities.Lite<ExternalProjectMemberEntity>>;
}

export const NotificationConfigEntity: Type<NotificationConfigEntity> = new Type<NotificationConfigEntity>("NotificationConfig");
export interface NotificationConfigEntity extends Entities.Entity {
  Type: "NotificationConfig";
  user: Entities.Lite<Authorization.UserEntity>;
  receiveNotifications: boolean;
  target: Entities.Lite<Entities.Entity>;
}

export namespace NotificationConfigMessage {
  export const Activated: MessageKey = new MessageKey("NotificationConfigMessage", "Activated");
  export const Deactivated: MessageKey = new MessageKey("NotificationConfigMessage", "Deactivated");
  export const Overriden: MessageKey = new MessageKey("NotificationConfigMessage", "Overriden");
}

export namespace NotificationConfigOperation {
  export const Save : Operations.ExecuteSymbol<NotificationConfigEntity> = registerSymbol("Operation", "NotificationConfigOperation.Save");
  export const Delete : Operations.DeleteSymbol<NotificationConfigEntity> = registerSymbol("Operation", "NotificationConfigOperation.Delete");
}

export const OrganizationalUnitEntity: Type<OrganizationalUnitEntity> = new Type<OrganizationalUnitEntity>("OrganizationalUnit");
export interface OrganizationalUnitEntity extends Entities.Entity {
  Type: "OrganizationalUnit";
  name: string;
}

export namespace OrganizationalUnitOperation {
  export const Save : Operations.ExecuteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Save");
  export const Delete : Operations.DeleteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Delete");
}

export namespace OutlookEventSelectorMessage {
  export const OutlookEvents: MessageKey = new MessageKey("OutlookEventSelectorMessage", "OutlookEvents");
  export const PleaseSelectAnEvent: MessageKey = new MessageKey("OutlookEventSelectorMessage", "PleaseSelectAnEvent");
}

export const PlanningGroupEntity: Type<PlanningGroupEntity> = new Type<PlanningGroupEntity>("PlanningGroup");
export interface PlanningGroupEntity extends Entities.Entity {
  Type: "PlanningGroup";
  name: string;
  projects: Entities.MList<Entities.Lite<ProjectEntity>>;
  users: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export namespace PlanningGroupOperation {
  export const Save : Operations.ExecuteSymbol<PlanningGroupEntity> = registerSymbol("Operation", "PlanningGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlanningGroupEntity> = registerSymbol("Operation", "PlanningGroupOperation.Delete");
}

export const PracticeEntity: Type<PracticeEntity> = new Type<PracticeEntity>("Practice");
export interface PracticeEntity extends Entities.Entity {
  Type: "Practice";
  organizationalUnit: OrganizationalUnitEntity;
  name: string;
  longName: string;
}

export namespace PracticeOperation {
  export const Save : Operations.ExecuteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Save");
  export const Delete : Operations.DeleteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Delete");
}

export const ProgressType: EnumType<ProgressType> = new EnumType<ProgressType>("ProgressType");
export type ProgressType =
  "Ok" |
  "Warning" |
  "Danger";

export const ProjectAccessType: EnumType<ProjectAccessType> = new EnumType<ProjectAccessType>("ProjectAccessType");
export type ProjectAccessType =
  "Read" |
  "Write" |
  "Admin";

export namespace ProjectAlert {
  export const AddedAsMemberOfProject : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.AddedAsMemberOfProject");
  export const RemovedAsMemberOfProject : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.RemovedAsMemberOfProject");
  export const NewProjectMember : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.NewProjectMember");
  export const ProjectMemberRemoved : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ProjectAlert.ProjectMemberRemoved");
}

export namespace ProjectAlertMessage {
  export const YouHaveBeenAddedAsMemberOfTarget: MessageKey = new MessageKey("ProjectAlertMessage", "YouHaveBeenAddedAsMemberOfTarget");
  export const YouHaveBeenRemovedAsMemberOfTarget: MessageKey = new MessageKey("ProjectAlertMessage", "YouHaveBeenRemovedAsMemberOfTarget");
  export const _0HaveBeenAddedAsMemberOfTarget: MessageKey = new MessageKey("ProjectAlertMessage", "_0HaveBeenAddedAsMemberOfTarget");
  export const _0HaveBeenRemovedAsMemberOfTarget: MessageKey = new MessageKey("ProjectAlertMessage", "_0HaveBeenRemovedAsMemberOfTarget");
}

export const ProjectArtifactEntity: Type<ProjectArtifactEntity> = new Type<ProjectArtifactEntity>("ProjectArtifact");
export interface ProjectArtifactEntity extends Entities.Entity {
  Type: "ProjectArtifact";
  artifactGroup: Entities.Lite<ProjectArtifactGroupEntity>;
  artifact: string;
  classificationTypes: Entities.MList<ProjectClassificationType>;
}

export const ProjectArtifactGroupEntity: Type<ProjectArtifactGroupEntity> = new Type<ProjectArtifactGroupEntity>("ProjectArtifactGroup");
export interface ProjectArtifactGroupEntity extends Entities.Entity {
  Type: "ProjectArtifactGroup";
  name: string;
}

export namespace ProjectArtifactGroupOperation {
  export const Save : Operations.ExecuteSymbol<ProjectArtifactGroupEntity> = registerSymbol("Operation", "ProjectArtifactGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectArtifactGroupEntity> = registerSymbol("Operation", "ProjectArtifactGroupOperation.Delete");
}

export namespace ProjectArtifactOperation {
  export const Save : Operations.ExecuteSymbol<ProjectArtifactEntity> = registerSymbol("Operation", "ProjectArtifactOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectArtifactEntity> = registerSymbol("Operation", "ProjectArtifactOperation.Delete");
}

export const ProjectClassificationAnswerEmbedded: Type<ProjectClassificationAnswerEmbedded> = new Type<ProjectClassificationAnswerEmbedded>("ProjectClassificationAnswerEmbedded");
export interface ProjectClassificationAnswerEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectClassificationAnswerEmbedded";
  question: Entities.Lite<ProjectClassificationItemEntity>;
  answer: Entities.Lite<ProjectClassificationAnswerEntity>;
  score: number;
}

export const ProjectClassificationAnswerEntity: Type<ProjectClassificationAnswerEntity> = new Type<ProjectClassificationAnswerEntity>("ProjectClassificationAnswer");
export interface ProjectClassificationAnswerEntity extends Entities.Entity {
  Type: "ProjectClassificationAnswer";
  classificationItem: Entities.Lite<ProjectClassificationItemEntity>;
  score: number;
  order: number;
  title: string;
  description: string;
}

export const ProjectClassificationEntity: Type<ProjectClassificationEntity> = new Type<ProjectClassificationEntity>("ProjectClassification");
export interface ProjectClassificationEntity extends Entities.Entity {
  Type: "ProjectClassification";
  project: Entities.Lite<ProjectEntity>;
  answers: Entities.MList<ProjectClassificationAnswerEmbedded>;
  classification: ProjectClassificationType;
}

export const ProjectClassificationItemEntity: Type<ProjectClassificationItemEntity> = new Type<ProjectClassificationItemEntity>("ProjectClassificationItem");
export interface ProjectClassificationItemEntity extends Entities.Entity {
  Type: "ProjectClassificationItem";
  number: number;
  title: string;
  description: string;
  answers: Entities.MList<ProjectClassificationAnswerEntity>;
}

export namespace ProjectClassificationItemOperation {
  export const Save : Operations.ExecuteSymbol<ProjectClassificationItemEntity> = registerSymbol("Operation", "ProjectClassificationItemOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectClassificationItemEntity> = registerSymbol("Operation", "ProjectClassificationItemOperation.Delete");
}

export namespace ProjectClassificationMessage {
  export const ProjectClassificationAndTailoringWizard: MessageKey = new MessageKey("ProjectClassificationMessage", "ProjectClassificationAndTailoringWizard");
  export const WelcomeToTheProjectClassificationAndTailoringWizard: MessageKey = new MessageKey("ProjectClassificationMessage", "WelcomeToTheProjectClassificationAndTailoringWizard");
  export const PleaseSelectOneOfTheOptions: MessageKey = new MessageKey("ProjectClassificationMessage", "PleaseSelectOneOfTheOptions");
  export const Start: MessageKey = new MessageKey("ProjectClassificationMessage", "Start");
  export const ApplicationGuideLines: MessageKey = new MessageKey("ProjectClassificationMessage", "ApplicationGuideLines");
  export const EvaluateEachFactorIndependentlyAndObjectively: MessageKey = new MessageKey("ProjectClassificationMessage", "EvaluateEachFactorIndependentlyAndObjectively");
  export const WhenUncertainChooseTheHigherScorePrecautionaryPrinciple: MessageKey = new MessageKey("ProjectClassificationMessage", "WhenUncertainChooseTheHigherScorePrecautionaryPrinciple");
  export const TheTotalSumIsAGuidelineAlsoConsiderQualitativeFactors: MessageKey = new MessageKey("ProjectClassificationMessage", "TheTotalSumIsAGuidelineAlsoConsiderQualitativeFactors");
  export const SeekASecondOpinionForComplexEvaluations: MessageKey = new MessageKey("ProjectClassificationMessage", "SeekASecondOpinionForComplexEvaluations");
  export const DocumentYourEvaluationBasisForLaterTraceability: MessageKey = new MessageKey("ProjectClassificationMessage", "DocumentYourEvaluationBasisForLaterTraceability");
  export const Previous: MessageKey = new MessageKey("ProjectClassificationMessage", "Previous");
  export const Next: MessageKey = new MessageKey("ProjectClassificationMessage", "Next");
  export const SaveResults: MessageKey = new MessageKey("ProjectClassificationMessage", "SaveResults");
  export const ProjectArtifactsFor0ProjectClassAre: MessageKey = new MessageKey("ProjectClassificationMessage", "ProjectArtifactsFor0ProjectClassAre");
}

export namespace ProjectClassificationOperation {
  export const Save : Operations.ExecuteSymbol<ProjectClassificationEntity> = registerSymbol("Operation", "ProjectClassificationOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectClassificationEntity> = registerSymbol("Operation", "ProjectClassificationOperation.Delete");
}

export const ProjectClassificationType: EnumType<ProjectClassificationType> = new EnumType<ProjectClassificationType>("ProjectClassificationType");
export type ProjectClassificationType =
  "Small" |
  "Medium" |
  "Large";

export const ProjectEmailRecipientEmbedded: Type<ProjectEmailRecipientEmbedded> = new Type<ProjectEmailRecipientEmbedded>("ProjectEmailRecipientEmbedded");
export interface ProjectEmailRecipientEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectEmailRecipientEmbedded";
  name: string;
  email: string;
  selected: boolean;
  source: Entities.Lite<Entities.Entity>;
}

export const ProjectEntity: Type<ProjectEntity> = new Type<ProjectEntity>("Project");
export interface ProjectEntity extends Entities.Entity, IProject {
  Type: "Project";
  name: string;
  type: ProjectType;
  classificationType: ProjectClassificationType | null;
  manager: Entities.Lite<Authorization.UserEntity> | null;
  description: string | null;
  state: ProjectState;
  phase: ProjectPhase | null;
  plannedStartDate: string /*DateOnly*/ | null;
  plannedEndDate: string /*DateOnly*/ | null;
  averageDailyRate: number;
  enableEncryption: boolean;
  encryptedSecret: string | null;
  isInternal: boolean;
  organizationChart: Files.FilePathEmbedded | null;
}

export namespace ProjectFileType {
  export const ChartFile : Files.FileTypeSymbol = registerSymbol("FileType", "ProjectFileType.ChartFile");
}

export const ProjectLiteModel: Type<ProjectLiteModel> = new Type<ProjectLiteModel>("ProjectLiteModel");
export interface ProjectLiteModel extends Entities.ModelEntity {
  Type: "ProjectLiteModel";
  name: string;
  type: ProjectType;
}

export const ProjectMemberEntity: Type<ProjectMemberEntity> = new Type<ProjectMemberEntity>("ProjectMember");
export interface ProjectMemberEntity extends Entities.Entity, IProjectMember {
  Type: "ProjectMember";
  project: Entities.Lite<ProjectEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  abbreviation: string | null;
  company: Entities.Lite<CompanyEntity> | null;
  position: Entities.Lite<ProjectPositionEntity> | null;
  protocolAccess: ProtocolAccess;
  hasBillingAccess: boolean;
  onlySamePractice: boolean;
  projectAccess: ProjectAccessType;
  onlyForAccess: boolean;
  hideInMyProject: boolean;
  deleted: boolean;
  dontDeleteOnSync: boolean;
}

export namespace ProjectMemberOperation {
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<ProjectMemberEntity, ProjectMemberEntity> = registerSymbol("Operation", "ProjectMemberOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<ProjectMemberEntity> = registerSymbol("Operation", "ProjectMemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectMemberEntity> = registerSymbol("Operation", "ProjectMemberOperation.Delete");
}

export namespace ProjectMessage {
  export const Working: MessageKey = new MessageKey("ProjectMessage", "Working");
  export const Billing: MessageKey = new MessageKey("ProjectMessage", "Billing");
  export const MembersOf0AreImportedFrom1: MessageKey = new MessageKey("ProjectMessage", "MembersOf0AreImportedFrom1");
  export const UsersWithProtocolAccess: MessageKey = new MessageKey("ProjectMessage", "UsersWithProtocolAccess");
  export const UsersWithProtocolAccessWrite: MessageKey = new MessageKey("ProjectMessage", "UsersWithProtocolAccessWrite");
  export const ControlsAccessToProMTModules: MessageKey = new MessageKey("ProjectMessage", "ControlsAccessToProMTModules");
  export const AreYouSureYouWantToArchiveTheProject0: MessageKey = new MessageKey("ProjectMessage", "AreYouSureYouWantToArchiveTheProject0");
  export const InvolvedUsers: MessageKey = new MessageKey("ProjectMessage", "InvolvedUsers");
  export const SelectHowToRemoveTheProjectMember: MessageKey = new MessageKey("ProjectMessage", "SelectHowToRemoveTheProjectMember");
  export const OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling: MessageKey = new MessageKey("ProjectMessage", "OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling");
  export const TheProjectWontBeShownInYourBoardsListOrForPlanning: MessageKey = new MessageKey("ProjectMessage", "TheProjectWontBeShownInYourBoardsListOrForPlanning");
  export const BillingUsers: MessageKey = new MessageKey("ProjectMessage", "BillingUsers");
  export const AdminUsers: MessageKey = new MessageKey("ProjectMessage", "AdminUsers");
  export const OldISOReportOlderThan6Month: MessageKey = new MessageKey("ProjectMessage", "OldISOReportOlderThan6Month");
  export const ActiveProjects: MessageKey = new MessageKey("ProjectMessage", "ActiveProjects");
  export const ExternalProjectMembersForMeetingProtocols: MessageKey = new MessageKey("ProjectMessage", "ExternalProjectMembersForMeetingProtocols");
  export const _0DoesNotExistAsProjectMemberInThe1Project: MessageKey = new MessageKey("ProjectMessage", "_0DoesNotExistAsProjectMemberInThe1Project");
  export const _0DoesNotExistAsExternalProjectMemberInThe1Project: MessageKey = new MessageKey("ProjectMessage", "_0DoesNotExistAsExternalProjectMemberInThe1Project");
  export const MyProjects: MessageKey = new MessageKey("ProjectMessage", "MyProjects");
  export const ProjectProgressHistory: MessageKey = new MessageKey("ProjectMessage", "ProjectProgressHistory");
  export const ProjectDurationIsFrom0To1: MessageKey = new MessageKey("ProjectMessage", "ProjectDurationIsFrom0To1");
  export const WorklogsWithOrderPosition: MessageKey = new MessageKey("ProjectMessage", "WorklogsWithOrderPosition");
  export const WorklogsWithoutOrderPosition: MessageKey = new MessageKey("ProjectMessage", "WorklogsWithoutOrderPosition");
  export const MeetingProtocols: MessageKey = new MessageKey("ProjectMessage", "MeetingProtocols");
  export const Stakeholders: MessageKey = new MessageKey("ProjectMessage", "Stakeholders");
  export const SelectAll: MessageKey = new MessageKey("ProjectMessage", "SelectAll");
  export const UnSelectAll: MessageKey = new MessageKey("ProjectMessage", "UnSelectAll");
  export const OnlyActive: MessageKey = new MessageKey("ProjectMessage", "OnlyActive");
  export const CurrentUserHasNotAnyAzureId: MessageKey = new MessageKey("ProjectMessage", "CurrentUserHasNotAnyAzureId");
  export const ThereIsNotAnyProjectStatusReportForThisProject: MessageKey = new MessageKey("ProjectMessage", "ThereIsNotAnyProjectStatusReportForThisProject");
  export const ThereIsNotAnyProjectStatusReportForThisProjectAndThisCustomer: MessageKey = new MessageKey("ProjectMessage", "ThereIsNotAnyProjectStatusReportForThisProjectAndThisCustomer");
  export const CurrentUserEmailIsEmpty: MessageKey = new MessageKey("ProjectMessage", "CurrentUserEmailIsEmpty");
  export const ProjectSplitSuccesfullyExecuted: MessageKey = new MessageKey("ProjectMessage", "ProjectSplitSuccesfullyExecuted");
  export const AllTheSelectedEntitiesHaveBeenSucesfullyMigrated: MessageKey = new MessageKey("ProjectMessage", "AllTheSelectedEntitiesHaveBeenSucesfullyMigrated");
  export const DoYouWantToOpenTheTargetProject0: MessageKey = new MessageKey("ProjectMessage", "DoYouWantToOpenTheTargetProject0");
  export const Options: MessageKey = new MessageKey("ProjectMessage", "Options");
  export const AccessControl: MessageKey = new MessageKey("ProjectMessage", "AccessControl");
  export const OnlyForMe: MessageKey = new MessageKey("ProjectMessage", "OnlyForMe");
  export const ReportTemplate: MessageKey = new MessageKey("ProjectMessage", "ReportTemplate");
  export const ProjectEncrypted: MessageKey = new MessageKey("ProjectMessage", "ProjectEncrypted");
  export const DataEncryptionPassword: MessageKey = new MessageKey("ProjectMessage", "DataEncryptionPassword");
  export const PleaseEnterYourDataEncryptionPassword: MessageKey = new MessageKey("ProjectMessage", "PleaseEnterYourDataEncryptionPassword");
  export const IncorrectPassword: MessageKey = new MessageKey("ProjectMessage", "IncorrectPassword");
  export const ThePasswordIsNotCorrectPleaseTryAgain: MessageKey = new MessageKey("ProjectMessage", "ThePasswordIsNotCorrectPleaseTryAgain");
  export const RemovePasswordAndLockAgain: MessageKey = new MessageKey("ProjectMessage", "RemovePasswordAndLockAgain");
  export const UnlockEncryptedContent: MessageKey = new MessageKey("ProjectMessage", "UnlockEncryptedContent");
  export const DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain: MessageKey = new MessageKey("ProjectMessage", "DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain");
  export const YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedEntities: MessageKey = new MessageKey("ProjectMessage", "YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedEntities");
  export const YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedEntities: MessageKey = new MessageKey("ProjectMessage", "YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedEntities");
  export const ChangeEncryptionPassword: MessageKey = new MessageKey("ProjectMessage", "ChangeEncryptionPassword");
  export const PleaseEnterCurrentEncryptionPassword: MessageKey = new MessageKey("ProjectMessage", "PleaseEnterCurrentEncryptionPassword");
  export const CheckPassword: MessageKey = new MessageKey("ProjectMessage", "CheckPassword");
  export const PasswordSuccessfullyChanged: MessageKey = new MessageKey("ProjectMessage", "PasswordSuccessfullyChanged");
  export const AnErrorInChangePasswordProcessOccuredPleaseTryAgain: MessageKey = new MessageKey("ProjectMessage", "AnErrorInChangePasswordProcessOccuredPleaseTryAgain");
  export const ProjectHasNotEncryptionPassword: MessageKey = new MessageKey("ProjectMessage", "ProjectHasNotEncryptionPassword");
  export const ThisPasswordIsNoLongerValid: MessageKey = new MessageKey("ProjectMessage", "ThisPasswordIsNoLongerValid");
  export const Initiation: MessageKey = new MessageKey("ProjectMessage", "Initiation");
  export const Planning: MessageKey = new MessageKey("ProjectMessage", "Planning");
  export const Execution: MessageKey = new MessageKey("ProjectMessage", "Execution");
  export const Configuration: MessageKey = new MessageKey("ProjectMessage", "Configuration");
  export const From: MessageKey = new MessageKey("ProjectMessage", "From");
  export const To: MessageKey = new MessageKey("ProjectMessage", "To");
  export const ThereIsNotAnyStakeholdersForThisProject: MessageKey = new MessageKey("ProjectMessage", "ThereIsNotAnyStakeholdersForThisProject");
  export const PleaseSelectTheEmailRecipientsFromStakeholdersList: MessageKey = new MessageKey("ProjectMessage", "PleaseSelectTheEmailRecipientsFromStakeholdersList");
  export const Delete: MessageKey = new MessageKey("ProjectMessage", "Delete");
  export const ProjectStateShouldBeActive: MessageKey = new MessageKey("ProjectMessage", "ProjectStateShouldBeActive");
  export const Parents: MessageKey = new MessageKey("ProjectMessage", "Parents");
  export const Children: MessageKey = new MessageKey("ProjectMessage", "Children");
  export const ShowChildren: MessageKey = new MessageKey("ProjectMessage", "ShowChildren");
  export const ChildProjects: MessageKey = new MessageKey("ProjectMessage", "ChildProjects");
  export const PD: MessageKey = new MessageKey("ProjectMessage", "PD");
  export const DownloadChart: MessageKey = new MessageKey("ProjectMessage", "DownloadChart");
  export const NeedsAProject: MessageKey = new MessageKey("ProjectMessage", "NeedsAProject");
  export const Members: MessageKey = new MessageKey("ProjectMessage", "Members");
  export const Plans: MessageKey = new MessageKey("ProjectMessage", "Plans");
  export const Project0InsideProgram: MessageKey = new MessageKey("ProjectMessage", "Project0InsideProgram");
  export const Parent: MessageKey = new MessageKey("ProjectMessage", "Parent");
}

export namespace ProjectOperation {
  export const Archive : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Archive");
  export const Reactivate : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Reactivate");
  export const ChangeToProgram : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.ChangeToProgram");
  export const Save : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Delete");
  export const DeleteWithAlternative : Operations.DeleteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.DeleteWithAlternative");
}

export namespace ProjectPermission {
  export const CanCreateProject : Basics.PermissionSymbol = registerSymbol("Permission", "ProjectPermission.CanCreateProject");
  export const AddNewUserToProjects : Basics.PermissionSymbol = registerSymbol("Permission", "ProjectPermission.AddNewUserToProjects");
}

export const ProjectPhase: EnumType<ProjectPhase> = new EnumType<ProjectPhase>("ProjectPhase");
export type ProjectPhase =
  "Initiating" |
  "Planing" |
  "Executing" |
  "Closing";

export const ProjectPositionEntity: Type<ProjectPositionEntity> = new Type<ProjectPositionEntity>("ProjectPosition");
export interface ProjectPositionEntity extends Entities.Entity {
  Type: "ProjectPosition";
  name: string;
}

export namespace ProjectPositionOperation {
  export const Save : Operations.ExecuteSymbol<ProjectPositionEntity> = registerSymbol("Operation", "ProjectPositionOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectPositionEntity> = registerSymbol("Operation", "ProjectPositionOperation.Delete");
}

export const ProjectState: EnumType<ProjectState> = new EnumType<ProjectState>("ProjectState");
export type ProjectState =
  "Active" |
  "Archived";

export const ProjectTab: EnumType<ProjectTab> = new EnumType<ProjectTab>("ProjectTab");
export type ProjectTab =
  "Initiation" |
  "Planning" |
  "Execution" |
  "Billing" |
  "Configuration";

export const ProjectType: EnumType<ProjectType> = new EnumType<ProjectType>("ProjectType");
export type ProjectType =
  "StandaloneProject" |
  "Program" |
  "ProjectInsideProgram";

export const ProtocolAccess: EnumType<ProtocolAccess> = new EnumType<ProtocolAccess>("ProtocolAccess");
export type ProtocolAccess =
  "Read" |
  "Write" |
  "None";

export const RemoveProjectFromUser: EnumType<RemoveProjectFromUser> = new EnumType<RemoveProjectFromUser>("RemoveProjectFromUser");
export type RemoveProjectFromUser =
  "DeleteProjectMember" |
  "HideProjectForPlanningOnly";

export const StakeholderEmailRecipientsModel: Type<StakeholderEmailRecipientsModel> = new Type<StakeholderEmailRecipientsModel>("StakeholderEmailRecipientsModel");
export interface StakeholderEmailRecipientsModel extends Entities.ModelEntity {
  Type: "StakeholderEmailRecipientsModel";
  project: Entities.Lite<ProjectEntity>;
  orderProject: Entities.Lite<Orders.OrderProjectEntity> | null;
  stakeholders: Entities.MList<ProjectEmailRecipientEmbedded>;
  accessToken: string;
}

export const UserProjectMixin: Type<UserProjectMixin> = new Type<UserProjectMixin>("UserProjectMixin");
export interface UserProjectMixin extends Entities.MixinEntity {
  Type: "UserProjectMixin";
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  personnelNumber: string | null;
  principalForNotification: Entities.Lite<Authorization.UserEntity> | null;
  organizationalUnit: OrganizationalUnitEntity | null;
  practice: PracticeEntity | null;
}

