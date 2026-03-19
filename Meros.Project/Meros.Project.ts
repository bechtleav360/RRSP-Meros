//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as UserAssets from '../../Framework/Extensions/Signum.UserAssets/Signum.UserAssets'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Rules from '../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Dashboard from '../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'

export interface IDynamicTaskScript {}

export const AccessLevel: EnumType<AccessLevel> = new EnumType<AccessLevel>("AccessLevel");
export type AccessLevel =
  "Read" |
  "Write" |
  "Admin";

export const CompanyEntity: Type<CompanyEntity> = new Type<CompanyEntity>("Company");
export interface CompanyEntity extends Entities.Entity {
  Type: "Company";
  name: string;
}

export namespace CompanyOperation {
  export const Save : Operations.ExecuteSymbol<CompanyEntity> = registerSymbol("Operation", "CompanyOperation.Save");
  export const Delete : Operations.DeleteSymbol<CompanyEntity> = registerSymbol("Operation", "CompanyOperation.Delete");
}

export namespace DomainCondition {
  export const ByParentDomain : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "DomainCondition.ByParentDomain");
  export const ByChildrenDomain : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "DomainCondition.ByChildrenDomain");
  export const Domain_Read : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "DomainCondition.Domain_Read");
  export const Domain_Write : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "DomainCondition.Domain_Write");
  export const Domain_Admin : Rules.TypeConditionSymbol = registerSymbol("TypeCondition", "DomainCondition.Domain_Admin");
}

export const DomainLevel: EnumType<DomainLevel> = new EnumType<DomainLevel>("DomainLevel");
export type DomainLevel =
  "Project" |
  "Program" |
  "Portfolio";

export const DomainRoleEntity: Type<DomainRoleEntity> = new Type<DomainRoleEntity>("DomainRole");
export interface DomainRoleEntity extends Entities.Entity, UserAssets.IUserAssetEntity {
  Type: "DomainRole";
  name: string;
  minimumUserRole: Entities.Lite<Authorization.RoleEntity>;
  level: DomainLevel;
  onlyFor: Entities.Lite<IDomainEntity> | null;
  guid: string /*Guid*/;
  types: Entities.MList<DomainRoleTypeEmbedded>;
}

export namespace DomainRoleMessage {
  export const ModulesAccessLevel: MessageKey = new MessageKey("DomainRoleMessage", "ModulesAccessLevel");
  export const Domains: MessageKey = new MessageKey("DomainRoleMessage", "Domains");
  export const DomainMembers: MessageKey = new MessageKey("DomainRoleMessage", "DomainMembers");
  export const Users: MessageKey = new MessageKey("DomainRoleMessage", "Users");
  export const MyDomainMember: MessageKey = new MessageKey("DomainRoleMessage", "MyDomainMember");
  export const _0CanNotBeSetFor1: MessageKey = new MessageKey("DomainRoleMessage", "_0CanNotBeSetFor1");
  export const _0IsNotCompatibeWithTheRoleFrom11BecauseDoesNotInheritFrom3: MessageKey = new MessageKey("DomainRoleMessage", "_0IsNotCompatibeWithTheRoleFrom11BecauseDoesNotInheritFrom3");
  export const Parent: MessageKey = new MessageKey("DomainRoleMessage", "Parent");
  export const Children: MessageKey = new MessageKey("DomainRoleMessage", "Children");
  export const NotSupportedFor0: MessageKey = new MessageKey("DomainRoleMessage", "NotSupportedFor0");
  export const Affects0: MessageKey = new MessageKey("DomainRoleMessage", "Affects0");
  export const ReportingParents: MessageKey = new MessageKey("DomainRoleMessage", "ReportingParents");
  export const NotDefined: MessageKey = new MessageKey("DomainRoleMessage", "NotDefined");
  export const ManagerOrResponsible: MessageKey = new MessageKey("DomainRoleMessage", "ManagerOrResponsible");
  export const AccessLevelLegend: MessageKey = new MessageKey("DomainRoleMessage", "AccessLevelLegend");
  export const AreYouSureYouWantToSetAccessLevelOfAllContainingEntitiesTo0: MessageKey = new MessageKey("DomainRoleMessage", "AreYouSureYouWantToSetAccessLevelOfAllContainingEntitiesTo0");
  export const ConfirmChangeAccessLevel: MessageKey = new MessageKey("DomainRoleMessage", "ConfirmChangeAccessLevel");
}

export namespace DomainRoleOperation {
  export const Save : Operations.ExecuteSymbol<DomainRoleEntity> = registerSymbol("Operation", "DomainRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainRoleEntity> = registerSymbol("Operation", "DomainRoleOperation.Delete");
}

export const DomainRoleTypeEmbedded: Type<DomainRoleTypeEmbedded> = new Type<DomainRoleTypeEmbedded>("DomainRoleTypeEmbedded");
export interface DomainRoleTypeEmbedded extends Entities.EmbeddedEntity {
  Type: "DomainRoleTypeEmbedded";
  entityType: Entities.Lite<Basics.TypeEntity>;
  accessLevel: AccessLevel;
}

export const DomainState: EnumType<DomainState> = new EnumType<DomainState>("DomainState");
export type DomainState =
  "Active" |
  "Archived";

export const ExternalMemberEntity: Type<ExternalMemberEntity> = new Type<ExternalMemberEntity>("ExternalMember");
export interface ExternalMemberEntity extends Entities.Entity, IDomainMember {
  Type: "ExternalMember";
  domain: Entities.Lite<IDomainEntity>;
  firstName: string;
  lastName: string;
  abbreviation: string;
  email: string | null;
  company: Entities.Lite<CompanyEntity>;
  position: Entities.Lite<MemberPositionEntity>;
  implicitlyAddedAsParticipant: boolean;
  deleted: boolean;
}

export namespace ExternalProjectMemberOperation {
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<ExternalMemberEntity, ExternalMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<ExternalMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExternalMemberEntity> = registerSymbol("Operation", "ExternalProjectMemberOperation.Delete");
}

export interface ICreateTaskEntity extends Entities.Entity {
}

export interface IDomainEntity extends Entities.Entity {
  averageDailyRate: number;
  state: DomainState;
  defaultDashboard: Entities.Lite<Dashboard.DashboardEntity> | null;
}

export interface IDomainMember extends Entities.Entity {
  company: Entities.Lite<CompanyEntity> | null;
  abbreviation: string | null;
}

export const MemberEntity: Type<MemberEntity> = new Type<MemberEntity>("Member");
export interface MemberEntity extends Entities.Entity, IDomainMember {
  Type: "Member";
  user: Entities.Lite<Authorization.UserEntity>;
  domain: Entities.Lite<IDomainEntity>;
  role: Entities.Lite<DomainRoleEntity>;
  deleted: boolean;
  abbreviation: string | null;
  company: Entities.Lite<CompanyEntity> | null;
  position: Entities.Lite<MemberPositionEntity> | null;
  onlyForAccess: boolean;
  dontDeleteOnSync: boolean;
}

export namespace MemberOperation {
  export const CopyToAnotherProject : Operations.ConstructSymbol_From<MemberEntity, MemberEntity> = registerSymbol("Operation", "MemberOperation.CopyToAnotherProject");
  export const Save : Operations.ExecuteSymbol<MemberEntity> = registerSymbol("Operation", "MemberOperation.Save");
  export const Delete : Operations.DeleteSymbol<MemberEntity> = registerSymbol("Operation", "MemberOperation.Delete");
}

export const MemberPositionEntity: Type<MemberPositionEntity> = new Type<MemberPositionEntity>("MemberPosition");
export interface MemberPositionEntity extends Entities.Entity {
  Type: "MemberPosition";
  name: string;
  level: DomainLevel | null;
}

export namespace MemberPositionOperation {
  export const Save : Operations.ExecuteSymbol<MemberPositionEntity> = registerSymbol("Operation", "MemberPositionOperation.Save");
  export const Delete : Operations.DeleteSymbol<MemberPositionEntity> = registerSymbol("Operation", "MemberPositionOperation.Delete");
}

export const MissingMembersModel: Type<MissingMembersModel> = new Type<MissingMembersModel>("MissingMembersModel");
export interface MissingMembersModel extends Entities.ModelEntity {
  Type: "MissingMembersModel";
  members: Entities.MList<Entities.Lite<MemberEntity>>;
  externalMembers: Entities.MList<Entities.Lite<ExternalMemberEntity>>;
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
  domains: Entities.MList<Entities.Lite<IDomainEntity>>;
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
export interface ProjectEntity extends Entities.Entity, IDomainEntity {
  Type: "Project";
  name: string;
  classificationType: ProjectClassificationType | null;
  manager: Entities.Lite<Authorization.UserEntity> | null;
  description: string | null;
  state: DomainState;
  phase: ProjectPhase | null;
  plannedStartDate: string /*DateOnly*/ | null;
  plannedEndDate: string /*DateOnly*/ | null;
  averageDailyRate: number;
  enableEncryption: boolean;
  encryptedSecret: string | null;
  organizationChart: Files.FilePathEmbedded | null;
  defaultDashboard: Entities.Lite<Dashboard.DashboardEntity> | null;
}

export namespace ProjectFileType {
  export const ChartFile : Files.FileTypeSymbol = registerSymbol("FileType", "ProjectFileType.ChartFile");
}

export namespace ProjectMessage {
  export const Working: MessageKey = new MessageKey("ProjectMessage", "Working");
  export const MembersOf0AreImportedFrom1: MessageKey = new MessageKey("ProjectMessage", "MembersOf0AreImportedFrom1");
  export const UsersWithProtocolAccess: MessageKey = new MessageKey("ProjectMessage", "UsersWithProtocolAccess");
  export const UsersWithProtocolAccessWrite: MessageKey = new MessageKey("ProjectMessage", "UsersWithProtocolAccessWrite");
  export const ControlsAccessToProMTModules: MessageKey = new MessageKey("ProjectMessage", "ControlsAccessToProMTModules");
  export const AreYouSureYouWantToArchiveTheProject0: MessageKey = new MessageKey("ProjectMessage", "AreYouSureYouWantToArchiveTheProject0");
  export const InvolvedUsers: MessageKey = new MessageKey("ProjectMessage", "InvolvedUsers");
  export const SelectHowToRemoveTheProjectMember: MessageKey = new MessageKey("ProjectMessage", "SelectHowToRemoveTheProjectMember");
  export const OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling: MessageKey = new MessageKey("ProjectMessage", "OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling");
  export const The0WontBeShownInYourBoardsListOrForPlanning: MessageKey = new MessageKey("ProjectMessage", "The0WontBeShownInYourBoardsListOrForPlanning");
  export const AdminUsers: MessageKey = new MessageKey("ProjectMessage", "AdminUsers");
  export const OldISOReportOlderThan6Month: MessageKey = new MessageKey("ProjectMessage", "OldISOReportOlderThan6Month");
  export const ActiveProjects: MessageKey = new MessageKey("ProjectMessage", "ActiveProjects");
  export const ExternalProjectMembersForMeetingProtocols: MessageKey = new MessageKey("ProjectMessage", "ExternalProjectMembersForMeetingProtocols");
  export const _0DoesNotExistAsProjectMemberInThe1Project: MessageKey = new MessageKey("ProjectMessage", "_0DoesNotExistAsProjectMemberInThe1Project");
  export const _0DoesNotExistAsExternalProjectMemberInThe1Project: MessageKey = new MessageKey("ProjectMessage", "_0DoesNotExistAsExternalProjectMemberInThe1Project");
  export const MyWork: MessageKey = new MessageKey("ProjectMessage", "MyWork");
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
  export const No0AssignedToYou: MessageKey = new MessageKey("ProjectMessage", "No0AssignedToYou");
  export const Select0: MessageKey = new MessageKey("ProjectMessage", "Select0");
  export const UnableToMigrateTask0BecauseWAsCreatedFrom1: MessageKey = new MessageKey("ProjectMessage", "UnableToMigrateTask0BecauseWAsCreatedFrom1");
  export const Systemrole: MessageKey = new MessageKey("ProjectMessage", "Systemrole");
  export const User0IsNotAMemberOfThis1YetPleaseAddHimAsAMember: MessageKey = new MessageKey("ProjectMessage", "User0IsNotAMemberOfThis1YetPleaseAddHimAsAMember");
  export const IsNotAMember: MessageKey = new MessageKey("ProjectMessage", "IsNotAMember");
  export const _0Role: MessageKey = new MessageKey("ProjectMessage", "_0Role");
  export const NeutralRole: MessageKey = new MessageKey("ProjectMessage", "NeutralRole");
  export const NeutralElement: MessageKey = new MessageKey("ProjectMessage", "NeutralElement");
  export const _0IsCurrentlyEditable: MessageKey = new MessageKey("ProjectMessage", "_0IsCurrentlyEditable");
  export const _0IsCurrentlyViewableOnly: MessageKey = new MessageKey("ProjectMessage", "_0IsCurrentlyViewableOnly");
}

export namespace ProjectOperation {
  export const Archive : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Archive");
  export const Reactivate : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Reactivate");
  export const Save : Operations.ExecuteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.Delete");
  export const DeleteWithAlternative : Operations.DeleteSymbol<ProjectEntity> = registerSymbol("Operation", "ProjectOperation.DeleteWithAlternative");
}

export namespace ProjectPermission {
  export const CanCreateProject : Basics.PermissionSymbol = registerSymbol("Permission", "ProjectPermission.CanCreateProject");
  export const CanCreateProgram : Basics.PermissionSymbol = registerSymbol("Permission", "ProjectPermission.CanCreateProgram");
  export const CanCreatePortfolio : Basics.PermissionSymbol = registerSymbol("Permission", "ProjectPermission.CanCreatePortfolio");
  export const AddNewUserToProjects : Basics.PermissionSymbol = registerSymbol("Permission", "ProjectPermission.AddNewUserToProjects");
}

export const ProjectPhase: EnumType<ProjectPhase> = new EnumType<ProjectPhase>("ProjectPhase");
export type ProjectPhase =
  "Initiating" |
  "Planning" |
  "Executing" |
  "Closing" |
  "Completed";

export const ProjectTab: EnumType<ProjectTab> = new EnumType<ProjectTab>("ProjectTab");
export type ProjectTab =
  "Initiation" |
  "Planning" |
  "Execution" |
  "Billing" |
  "Financials" |
  "Configuration";

export const RemoveProjectFromUser: EnumType<RemoveProjectFromUser> = new EnumType<RemoveProjectFromUser>("RemoveProjectFromUser");
export type RemoveProjectFromUser =
  "DeleteProjectMember" |
  "HideProjectForPlanningOnly";

export const StakeholderEmailRecipientsModel: Type<StakeholderEmailRecipientsModel> = new Type<StakeholderEmailRecipientsModel>("StakeholderEmailRecipientsModel");
export interface StakeholderEmailRecipientsModel extends Entities.ModelEntity {
  Type: "StakeholderEmailRecipientsModel";
  domain: Entities.Lite<IDomainEntity>;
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

