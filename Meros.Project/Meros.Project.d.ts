import { MessageKey, Type, EnumType } from '../../Framework/Signum/React/Reflection';
import * as Entities from '../../Framework/Signum/React/Signum.Entities';
import * as Operations from '../../Framework/Signum/React/Signum.Operations';
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts';
export interface IDynamicTaskScript {
}
export declare const CompanyEntity: Type<CompanyEntity>;
export interface CompanyEntity extends Entities.Entity {
    Type: "Company";
    name: string;
}
export declare module CompanyOperation {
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
export declare module ExternalProjectMemberOperation {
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
export declare module NotificationConfigMessage {
    const Activated: MessageKey;
    const Deactivated: MessageKey;
    const Overriden: MessageKey;
}
export declare module NotificationConfigOperation {
    const Save: Operations.ExecuteSymbol<NotificationConfigEntity>;
    const Delete: Operations.DeleteSymbol<NotificationConfigEntity>;
}
export declare const ProjectAccessType: EnumType<ProjectAccessType>;
export type ProjectAccessType = "Read" | "Write" | "Admin";
export declare module ProjectAlert {
    const AddedAsMemberOfProject: Alerts.AlertTypeSymbol;
    const RemovedAsMemberOfProject: Alerts.AlertTypeSymbol;
    const NewProjectMember: Alerts.AlertTypeSymbol;
    const ProjectMemberRemoved: Alerts.AlertTypeSymbol;
}
export declare module ProjectAlertMessage {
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
}
export declare const ProjectEntity: Type<ProjectEntity>;
export interface ProjectEntity extends Entities.Entity {
    Type: "Project";
    name: string;
    projectManager: Entities.Lite<Authorization.UserEntity> | null;
    description: string | null;
    state: ProjectState;
    plannedStartDate: string | null;
    plannedEndDate: string | null;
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
    projectAccess: ProjectAccessType;
    onlyForAccess: boolean;
    deleted: boolean;
}
export declare module ProjectMemberOperation {
    const CopyToAnotherProject: Operations.ConstructSymbol_From<ProjectMemberEntity, ProjectMemberEntity>;
    const Save: Operations.ExecuteSymbol<ProjectMemberEntity>;
    const Delete: Operations.DeleteSymbol<ProjectMemberEntity>;
}
export declare module ProjectMessage {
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
}
export declare module ProjectOperation {
    const Archive: Operations.ExecuteSymbol<ProjectEntity>;
    const Reactivate: Operations.ExecuteSymbol<ProjectEntity>;
    const Save: Operations.ExecuteSymbol<ProjectEntity>;
    const Delete: Operations.DeleteSymbol<ProjectEntity>;
}
export declare const ProjectPositionEntity: Type<ProjectPositionEntity>;
export interface ProjectPositionEntity extends Entities.Entity {
    Type: "ProjectPosition";
    name: string;
}
export declare module ProjectPositionOperation {
    const Save: Operations.ExecuteSymbol<ProjectPositionEntity>;
    const Delete: Operations.DeleteSymbol<ProjectPositionEntity>;
}
export declare const ProjectState: EnumType<ProjectState>;
export type ProjectState = "Active" | "Archived";
export declare const ProjectUserMixin: Type<ProjectUserMixin>;
export interface ProjectUserMixin extends Entities.MixinEntity {
    Type: "ProjectUserMixin";
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
    emailSignatureComment: string | null;
}
export declare const ProtocolAccess: EnumType<ProtocolAccess>;
export type ProtocolAccess = "Read" | "Write" | "None";
export declare const RemoveProjectFromUser: EnumType<RemoveProjectFromUser>;
export type RemoveProjectFromUser = "DeleteProjectMember" | "HideProjectForPlanningOnly";
//# sourceMappingURL=Meros.Project.d.ts.map