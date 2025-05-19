import { MessageKey, Type, EnumType } from '../../Framework/Signum/React/Reflection';
import * as Entities from '../../Framework/Signum/React/Signum.Entities';
import * as Basics from '../../Framework/Signum/React/Signum.Basics';
import * as Operations from '../../Framework/Signum/React/Signum.Operations';
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files';
import * as Orders from './Orders/Meros.Project.Orders';
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts';
export interface IDynamicTaskScript {
}
export declare const AccessTokenEntity: Type<AccessTokenEntity>;
export interface AccessTokenEntity extends Entities.Entity {
    Type: "AccessToken";
    accessTokenType: AccessTokenTypeSymbol;
    project: Entities.Lite<ProjectEntity> | null;
    personalAccessToken: string;
    email: string | null;
}
export declare namespace AccessTokenOperation {
    const Save: Operations.ExecuteSymbol<AccessTokenEntity>;
    const Delete: Operations.DeleteSymbol<AccessTokenEntity>;
}
export declare const AccessTokenTypeSymbol: Type<AccessTokenTypeSymbol>;
export interface AccessTokenTypeSymbol extends Basics.Symbol {
    Type: "AccessTokenType";
}
export declare const CompanyEntity: Type<CompanyEntity>;
export interface CompanyEntity extends Entities.Entity {
    Type: "Company";
    name: string;
}
export declare namespace CompanyOperation {
    const Save: Operations.ExecuteSymbol<CompanyEntity>;
    const Delete: Operations.DeleteSymbol<CompanyEntity>;
}
export declare const ExternalProjectMemberEntity: Type<ExternalProjectMemberEntity>;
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
export declare namespace ExternalProjectMemberOperation {
    const CopyToAnotherProject: Operations.ConstructSymbol_From<ExternalProjectMemberEntity, ExternalProjectMemberEntity>;
    const Save: Operations.ExecuteSymbol<ExternalProjectMemberEntity>;
    const Delete: Operations.DeleteSymbol<ExternalProjectMemberEntity>;
}
export interface IProjectMember extends Entities.Entity {
    company: Entities.Lite<CompanyEntity> | null;
    abbreviation: string | null;
}
export declare const MissingMembersModel: Type<MissingMembersModel>;
export interface MissingMembersModel extends Entities.ModelEntity {
    Type: "MissingMembersModel";
    members: Entities.MList<Entities.Lite<ProjectMemberEntity>>;
    externalMembers: Entities.MList<Entities.Lite<ExternalProjectMemberEntity>>;
}
export declare const NotificationConfigEntity: Type<NotificationConfigEntity>;
export interface NotificationConfigEntity extends Entities.Entity {
    Type: "NotificationConfig";
    user: Entities.Lite<Authorization.UserEntity>;
    receiveNotifications: boolean;
    target: Entities.Lite<Entities.Entity>;
}
export declare namespace NotificationConfigMessage {
    const Activated: MessageKey;
    const Deactivated: MessageKey;
    const Overriden: MessageKey;
}
export declare namespace NotificationConfigOperation {
    const Save: Operations.ExecuteSymbol<NotificationConfigEntity>;
    const Delete: Operations.DeleteSymbol<NotificationConfigEntity>;
}
export declare const OrganizationalUnit: EnumType<OrganizationalUnit>;
export type OrganizationalUnit = "Dev" | "Biz" | "Ops" | "Aus";
export declare namespace OutlookEventSelectorMessage {
    const OutlookEvents: MessageKey;
    const PleaseSelectAnEvent: MessageKey;
}
export declare const PlanningGroupEntity: Type<PlanningGroupEntity>;
export interface PlanningGroupEntity extends Entities.Entity {
    Type: "PlanningGroup";
    name: string;
    projects: Entities.MList<Entities.Lite<ProjectEntity>>;
    users: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}
export declare namespace PlanningGroupOperation {
    const Save: Operations.ExecuteSymbol<PlanningGroupEntity>;
    const Delete: Operations.DeleteSymbol<PlanningGroupEntity>;
}
export declare const PracticeEntity: Type<PracticeEntity>;
export interface PracticeEntity extends Entities.Entity {
    Type: "Practice";
    organizationalUnit: OrganizationalUnit;
    name: string;
    longName: string;
}
export declare namespace PracticeOperation {
    const Save: Operations.ExecuteSymbol<PracticeEntity>;
    const Delete: Operations.DeleteSymbol<PracticeEntity>;
}
export declare const ProjectAccessType: EnumType<ProjectAccessType>;
export type ProjectAccessType = "Read" | "Write" | "Admin";
export declare namespace ProjectAlert {
    const AddedAsMemberOfProject: Alerts.AlertTypeSymbol;
    const RemovedAsMemberOfProject: Alerts.AlertTypeSymbol;
    const NewProjectMember: Alerts.AlertTypeSymbol;
    const ProjectMemberRemoved: Alerts.AlertTypeSymbol;
}
export declare namespace ProjectAlertMessage {
    const YouHaveBeenAddedAsMemberOfTarget: MessageKey;
    const YouHaveBeenRemovedAsMemberOfTarget: MessageKey;
    const _0HaveBeenAddedAsMemberOfTarget: MessageKey;
    const _0HaveBeenRemovedAsMemberOfTarget: MessageKey;
}
export declare const ProjectEmailRecipientEmbedded: Type<ProjectEmailRecipientEmbedded>;
export interface ProjectEmailRecipientEmbedded extends Entities.EmbeddedEntity {
    Type: "ProjectEmailRecipientEmbedded";
    name: string;
    email: string;
    selected: boolean;
    source: Entities.Lite<Entities.Entity>;
}
export declare const ProjectEntity: Type<ProjectEntity>;
export interface ProjectEntity extends Entities.Entity {
    Type: "Project";
    name: string;
    parent: Entities.Lite<ProjectEntity> | null;
    projectManager: Entities.Lite<Authorization.UserEntity> | null;
    description: string | null;
    state: ProjectState;
    plannedStartDate: string | null;
    plannedEndDate: string | null;
    averageDailyRate: number;
    enableEncryption: boolean;
    encryptedSecret: string | null;
    isInternalProject: boolean;
    projectOrganizationChart: Files.FilePathEmbedded | null;
}
export declare namespace ProjectFileType {
    const ChartFile: Files.FileTypeSymbol;
}
export declare const ProjectMemberEntity: Type<ProjectMemberEntity>;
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
export declare namespace ProjectMemberOperation {
    const CopyToAnotherProject: Operations.ConstructSymbol_From<ProjectMemberEntity, ProjectMemberEntity>;
    const Save: Operations.ExecuteSymbol<ProjectMemberEntity>;
    const Delete: Operations.DeleteSymbol<ProjectMemberEntity>;
}
export declare namespace ProjectMessage {
    const Working: MessageKey;
    const Billing: MessageKey;
    const MembersOf0AreImportedFrom1: MessageKey;
    const UsersWithProtocolAccess: MessageKey;
    const UsersWithProtocolAccessWrite: MessageKey;
    const ControlsAccessToProMTModules: MessageKey;
    const AreYouSureYouWantToArchiveTheProject0: MessageKey;
    const InvolvedUsers: MessageKey;
    const SelectHowToRemoveTheProjectMember: MessageKey;
    const OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling: MessageKey;
    const TheProjectWontBeShownInYourBoardsListOrForPlanning: MessageKey;
    const BillingUsers: MessageKey;
    const AdminUsers: MessageKey;
    const OldISOReportOlderThan6Month: MessageKey;
    const ActiveProjects: MessageKey;
    const ExternalProjectMembersForMeetingProtocols: MessageKey;
    const _0DoesNotExistAsProjectMemberInThe1Project: MessageKey;
    const _0DoesNotExistAsExternalProjectMemberInThe1Project: MessageKey;
    const MyProjects: MessageKey;
    const ProjectProgressHistory: MessageKey;
    const ProjectDurationIsFrom0To1: MessageKey;
    const WorklogsWithOrderPosition: MessageKey;
    const WorklogsWithoutOrderPosition: MessageKey;
    const MeetingProtocols: MessageKey;
    const Stakeholders: MessageKey;
    const SelectAll: MessageKey;
    const UnSelectAll: MessageKey;
    const OnlyActive: MessageKey;
    const CurrentUserHasNotAnyAzureId: MessageKey;
    const ThereIsNotAnyProjectStatusReportForThisProject: MessageKey;
    const ThereIsNotAnyProjectStatusReportForThisProjectAndThisCustomer: MessageKey;
    const CurrentUserEmailIsEmpty: MessageKey;
    const ProjectSplitSuccesfullyExecuted: MessageKey;
    const AllTheSelectedEntitiesHaveBeenSucesfullyMigrated: MessageKey;
    const DoYouWantToOpenTheTargetProject0: MessageKey;
    const Options: MessageKey;
    const AccessControl: MessageKey;
    const OnlyForMe: MessageKey;
    const ReportTemplate: MessageKey;
    const ProjectEncrypted: MessageKey;
    const DataEncryptionPassword: MessageKey;
    const PleaseEnterYourDataEncryptionPassword: MessageKey;
    const IncorrectPassword: MessageKey;
    const ThePasswordIsNotCorrectPleaseTryAgain: MessageKey;
    const RemovePasswordAndLockAgain: MessageKey;
    const UnlockEncryptedContent: MessageKey;
    const DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain: MessageKey;
    const YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedEntities: MessageKey;
    const YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedEntities: MessageKey;
    const ChangeEncryptionPassword: MessageKey;
    const PleaseEnterCurrentEncryptionPassword: MessageKey;
    const CheckPassword: MessageKey;
    const PasswordSuccessfullyChanged: MessageKey;
    const AnErrorInChangePasswordProcessOccuredPleaseTryAgain: MessageKey;
    const ProjectHasNotEncryptionPassword: MessageKey;
    const ThisPasswordIsNoLongerValid: MessageKey;
    const Initiation: MessageKey;
    const Planning: MessageKey;
    const Execution: MessageKey;
    const Configuration: MessageKey;
    const From: MessageKey;
    const To: MessageKey;
    const ThereIsNotAnyStakeholdersForThisProject: MessageKey;
    const PleaseSelectTheEmailRecipientsFromStakeholdersList: MessageKey;
    const Delete: MessageKey;
    const ProjectStateShouldBeActive: MessageKey;
    const Parents: MessageKey;
    const Children: MessageKey;
    const ShowChildren: MessageKey;
    const ChildProjects: MessageKey;
    const PD: MessageKey;
    const DownloadChart: MessageKey;
}
export declare namespace ProjectOperation {
    const Archive: Operations.ExecuteSymbol<ProjectEntity>;
    const Reactivate: Operations.ExecuteSymbol<ProjectEntity>;
    const Save: Operations.ExecuteSymbol<ProjectEntity>;
    const Delete: Operations.DeleteSymbol<ProjectEntity>;
    const DeleteWithAlternative: Operations.DeleteSymbol<ProjectEntity>;
}
export declare namespace ProjectPermission {
    const CanCreateProject: Basics.PermissionSymbol;
    const AddNewUserToProjects: Basics.PermissionSymbol;
}
export declare const ProjectPhase: EnumType<ProjectPhase>;
export type ProjectPhase = "Initiation" | "Planning" | "Execution" | "Billing" | "Configuration";
export declare const ProjectPositionEntity: Type<ProjectPositionEntity>;
export interface ProjectPositionEntity extends Entities.Entity {
    Type: "ProjectPosition";
    name: string;
}
export declare namespace ProjectPositionOperation {
    const Save: Operations.ExecuteSymbol<ProjectPositionEntity>;
    const Delete: Operations.DeleteSymbol<ProjectPositionEntity>;
}
export declare const ProjectProgressType: EnumType<ProjectProgressType>;
export type ProjectProgressType = "Ok" | "Warning" | "Danger";
export declare const ProjectState: EnumType<ProjectState>;
export type ProjectState = "Active" | "Archived";
export declare const ProtocolAccess: EnumType<ProtocolAccess>;
export type ProtocolAccess = "Read" | "Write" | "None";
export declare const RemoveProjectFromUser: EnumType<RemoveProjectFromUser>;
export type RemoveProjectFromUser = "DeleteProjectMember" | "HideProjectForPlanningOnly";
export declare const StakeholderEmailRecipientsModel: Type<StakeholderEmailRecipientsModel>;
export interface StakeholderEmailRecipientsModel extends Entities.ModelEntity {
    Type: "StakeholderEmailRecipientsModel";
    project: Entities.Lite<ProjectEntity>;
    orderProject: Entities.Lite<Orders.OrderProjectEntity> | null;
    stakeholders: Entities.MList<ProjectEmailRecipientEmbedded>;
    accessToken: string;
}
export declare const UserProjectMixin: Type<UserProjectMixin>;
export interface UserProjectMixin extends Entities.MixinEntity {
    Type: "UserProjectMixin";
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
    personnelNumber: string | null;
    principalForNotification: Entities.Lite<Authorization.UserEntity> | null;
    organizationlUnit: OrganizationalUnit | null;
    practice: PracticeEntity | null;
}
//# sourceMappingURL=Meros.Project.d.ts.map