//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Project from '../Meros.Project/Meros.Project'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Protocol from '../Meros.Protocol/Meros.Protocol'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Templates from '../../Framework/Extensions/Signum.Mailing/Signum.Mailing.Templates'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'


export const CompletedActivityEmbedded: Type<CompletedActivityEmbedded> = new Type<CompletedActivityEmbedded>("CompletedActivityEmbedded");
export interface CompletedActivityEmbedded extends Entities.EmbeddedEntity {
  Type: "CompletedActivityEmbedded";
  activity: string;
  completedOn: string /*DateOnly*/ | null;
}

export const ConsumedCostStatisticsEmbedded: Type<ConsumedCostStatisticsEmbedded> = new Type<ConsumedCostStatisticsEmbedded>("ConsumedCostStatisticsEmbedded");
export interface ConsumedCostStatisticsEmbedded extends Entities.EmbeddedEntity {
  Type: "ConsumedCostStatisticsEmbedded";
  maxCost: number | null;
  consumedCost: number;
  billedCost: number;
}

export const ConsumedTimeStatisticsEmbedded: Type<ConsumedTimeStatisticsEmbedded> = new Type<ConsumedTimeStatisticsEmbedded>("ConsumedTimeStatisticsEmbedded");
export interface ConsumedTimeStatisticsEmbedded extends Entities.EmbeddedEntity {
  Type: "ConsumedTimeStatisticsEmbedded";
  maxTime: number | null;
  consumedTime: number;
  billedTime: number;
}

export const DomainRoleStatusReportMixin: Type<DomainRoleStatusReportMixin> = new Type<DomainRoleStatusReportMixin>("DomainRoleStatusReportMixin");
export interface DomainRoleStatusReportMixin extends Entities.MixinEntity {
  Type: "DomainRoleStatusReportMixin";
  alertForNewChildStatusReport: boolean;
}

export const DomainStatusReportMixin: Type<DomainStatusReportMixin> = new Type<DomainStatusReportMixin>("DomainStatusReportMixin");
export interface DomainStatusReportMixin extends Entities.MixinEntity {
  Type: "DomainStatusReportMixin";
  statusReportEmailTemplate: Entities.Lite<Templates.EmailTemplateEntity> | null;
}

export const MilestoneEmbedded: Type<MilestoneEmbedded> = new Type<MilestoneEmbedded>("MilestoneEmbedded");
export interface MilestoneEmbedded extends Entities.EmbeddedEntity {
  Type: "MilestoneEmbedded";
  milestone: string;
  targetDate: string /*DateOnly*/ | null;
  actualDate: string /*DateOnly*/ | null;
  comment: string | null;
  priority: MilestonePriority | null;
  linkedMilestone: Entities.Lite<Protocol.MilestoneEntity> | null;
}

export const MilestonePriority: EnumType<MilestonePriority> = new EnumType<MilestonePriority>("MilestonePriority");
export type MilestonePriority =
  "Low" |
  "Medium" |
  "High";

export const NextActivityEmbedded: Type<NextActivityEmbedded> = new Type<NextActivityEmbedded>("NextActivityEmbedded");
export interface NextActivityEmbedded extends Entities.EmbeddedEntity {
  Type: "NextActivityEmbedded";
  activity: string;
  targetDate: string /*DateOnly*/ | null;
}

export const PendingDecisionEmbedded: Type<PendingDecisionEmbedded> = new Type<PendingDecisionEmbedded>("PendingDecisionEmbedded");
export interface PendingDecisionEmbedded extends Entities.EmbeddedEntity {
  Type: "PendingDecisionEmbedded";
  description: string;
  responsible: Entities.Lite<Project.IDomainMember>;
  date: string /*DateOnly*/ | null;
  comment: string | null;
}

export const ProjectOverallProgressEmbedded: Type<ProjectOverallProgressEmbedded> = new Type<ProjectOverallProgressEmbedded>("ProjectOverallProgressEmbedded");
export interface ProjectOverallProgressEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectOverallProgressEmbedded";
  status: Project.ProgressType;
  progress: number;
  comment: string;
}

export const ProjectProgressStatusEmbedded: Type<ProjectProgressStatusEmbedded> = new Type<ProjectProgressStatusEmbedded>("ProjectProgressStatusEmbedded");
export interface ProjectProgressStatusEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectProgressStatusEmbedded";
  status: Project.ProgressType;
  lastStatus: Project.ProgressType;
  comment: string | null;
  tempReportingLastStatus: Project.ProgressType | null;
  tempReportingStatus: Project.ProgressType | null;
  tempReportingComment: string | null;
  tempReportingReason: string | null;
}

export const ProjectStatusReportEmbedded: Type<ProjectStatusReportEmbedded> = new Type<ProjectStatusReportEmbedded>("ProjectStatusReportEmbedded");
export interface ProjectStatusReportEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectStatusReportEmbedded";
  projectStatusReport: Entities.Lite<StatusReportEntity>;
  comment: string | null;
}

export namespace ProjectStatusReportFileType {
  export const ProjectStatusReport : Files.FileTypeSymbol = registerSymbol("FileType", "ProjectStatusReportFileType.ProjectStatusReport");
}

export const RiskOrIssueEmbedded: Type<RiskOrIssueEmbedded> = new Type<RiskOrIssueEmbedded>("RiskOrIssueEmbedded");
export interface RiskOrIssueEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskOrIssueEmbedded";
  type: RiskOrIssueType;
  riskOrIssue: string;
  mitigationMeasure: string;
  probability: number | null;
  impact: number | null;
}

export const RiskOrIssueType: EnumType<RiskOrIssueType> = new EnumType<RiskOrIssueType>("RiskOrIssueType");
export type RiskOrIssueType =
  "Risk" |
  "Issue";

export namespace SpecialUserQueryPermission {
  export const ChangeSpecialUserQuery : Basics.PermissionSymbol = registerSymbol("Permission", "SpecialUserQueryPermission.ChangeSpecialUserQuery");
}

export const SpecialUserQueryType: EnumType<SpecialUserQueryType> = new EnumType<SpecialUserQueryType>("SpecialUserQueryType");
export type SpecialUserQueryType =
  "StatusReport";

export namespace StatusReportAlert {
  export const NewStatusReportIsCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "StatusReportAlert.NewStatusReportIsCreated");
}

export namespace StatusReportAlertMessage {
  export const NewStatusReportForTargetIsAvailable: MessageKey = new MessageKey("StatusReportAlertMessage", "NewStatusReportForTargetIsAvailable");
}

export const StatusReportEntity: Type<StatusReportEntity> = new Type<StatusReportEntity>("StatusReport");
export interface StatusReportEntity extends Entities.Entity {
  Type: "StatusReport";
  reportDate: string /*DateOnly*/;
  isLast: boolean;
  domain: Entities.Lite<Project.IDomainEntity>;
  customer: Entities.Lite<Entities.Entity> | null;
  lastOverallProgress: ProjectOverallProgressEmbedded;
  overallProgress: ProjectOverallProgressEmbedded;
  budget: ProjectProgressStatusEmbedded;
  scope: ProjectProgressStatusEmbedded;
  timeLine: ProjectProgressStatusEmbedded;
  resources: ProjectProgressStatusEmbedded;
  risksAndIssues: ProjectProgressStatusEmbedded;
  dependencies: ProjectProgressStatusEmbedded;
  consumedTime: ConsumedTimeStatisticsEmbedded;
  consumedCost: ConsumedCostStatisticsEmbedded | null;
  topRisksAndIssues: Entities.MList<RiskOrIssueEmbedded>;
  recentMilestones: Entities.MList<MilestoneEmbedded>;
  lastImportantActivities: Entities.MList<CompletedActivityEmbedded>;
  nextImportantActivities: Entities.MList<NextActivityEmbedded>;
  projectStatusReports: Entities.MList<ProjectStatusReportEmbedded>;
  pendingDecisions: Entities.MList<PendingDecisionEmbedded>;
  generatedFile: Files.FilePathEmbedded | null;
  addOrderPositionsToReport: boolean;
  includeNonBillableOrderPositions: boolean;
}

export namespace StatusReportMessage {
  export const ProjectStatusOverview: MessageKey = new MessageKey("StatusReportMessage", "ProjectStatusOverview");
  export const KeyProjectIndicators: MessageKey = new MessageKey("StatusReportMessage", "KeyProjectIndicators");
  export const TopRisksAndIssues: MessageKey = new MessageKey("StatusReportMessage", "TopRisksAndIssues");
  export const RecentMilestones: MessageKey = new MessageKey("StatusReportMessage", "RecentMilestones");
  export const KeyIndicator: MessageKey = new MessageKey("StatusReportMessage", "KeyIndicator");
  export const ImportantActivitiesInTheLastTwoWeeks: MessageKey = new MessageKey("StatusReportMessage", "ImportantActivitiesInTheLastTwoWeeks");
  export const ImportantActivitiesInTheNextTwoWeeks: MessageKey = new MessageKey("StatusReportMessage", "ImportantActivitiesInTheNextTwoWeeks");
  export const PendingDecisionsOpenItemsInformation: MessageKey = new MessageKey("StatusReportMessage", "PendingDecisionsOpenItemsInformation");
  export const InvalidPresentationFormat: MessageKey = new MessageKey("StatusReportMessage", "InvalidPresentationFormat");
  export const AlternativeTextFor0IsNotSet: MessageKey = new MessageKey("StatusReportMessage", "AlternativeTextFor0IsNotSet");
  export const ProgressFromLast: MessageKey = new MessageKey("StatusReportMessage", "ProgressFromLast");
  export const ReportTemplate: MessageKey = new MessageKey("StatusReportMessage", "ReportTemplate");
  export const LastStatusReport: MessageKey = new MessageKey("StatusReportMessage", "LastStatusReport");
  export const FirstAssignATemplateToThisProject: MessageKey = new MessageKey("StatusReportMessage", "FirstAssignATemplateToThisProject");
  export const NoComment: MessageKey = new MessageKey("StatusReportMessage", "NoComment");
  export const Next: MessageKey = new MessageKey("StatusReportMessage", "Next");
  export const Previous: MessageKey = new MessageKey("StatusReportMessage", "Previous");
  export const ReportDate: MessageKey = new MessageKey("StatusReportMessage", "ReportDate");
  export const ImportFromRisks: MessageKey = new MessageKey("StatusReportMessage", "ImportFromRisks");
  export const ImportFromMilestones: MessageKey = new MessageKey("StatusReportMessage", "ImportFromMilestones");
  export const ImportFromProtocolPoints: MessageKey = new MessageKey("StatusReportMessage", "ImportFromProtocolPoints");
  export const ThereIsNotAnyProjectStatusReportForThisProject: MessageKey = new MessageKey("StatusReportMessage", "ThereIsNotAnyProjectStatusReportForThisProject");
  export const PleaseFirstGenerateTheReportFile: MessageKey = new MessageKey("StatusReportMessage", "PleaseFirstGenerateTheReportFile");
  export const StatusReportEmailTemplateIsNotConfigured: MessageKey = new MessageKey("StatusReportMessage", "StatusReportEmailTemplateIsNotConfigured");
  export const GenerateStatusReportFirst: MessageKey = new MessageKey("StatusReportMessage", "GenerateStatusReportFirst");
  export const StatusReportTemplateNotFound: MessageKey = new MessageKey("StatusReportMessage", "StatusReportTemplateNotFound");
  export const NoReportFound: MessageKey = new MessageKey("StatusReportMessage", "NoReportFound");
  export const SourceNotUpdated: MessageKey = new MessageKey("StatusReportMessage", "SourceNotUpdated");
  export const UpdateInTheFutureAvailable: MessageKey = new MessageKey("StatusReportMessage", "UpdateInTheFutureAvailable");
  export const LastReportDate0: MessageKey = new MessageKey("StatusReportMessage", "LastReportDate0");
  export const AggregateChildrens: MessageKey = new MessageKey("StatusReportMessage", "AggregateChildrens");
  export const Reason: MessageKey = new MessageKey("StatusReportMessage", "Reason");
  export const Simple: MessageKey = new MessageKey("StatusReportMessage", "Simple");
  export const Full: MessageKey = new MessageKey("StatusReportMessage", "Full");
  export const Progress: MessageKey = new MessageKey("StatusReportMessage", "Progress");
  export const ProgressFromLastStatusReport: MessageKey = new MessageKey("StatusReportMessage", "ProgressFromLastStatusReport");
  export const Budget: MessageKey = new MessageKey("StatusReportMessage", "Budget");
  export const UpdateOverallProgress: MessageKey = new MessageKey("StatusReportMessage", "UpdateOverallProgress");
  export const ExportToExcel: MessageKey = new MessageKey("StatusReportMessage", "ExportToExcel");
  export const Comment: MessageKey = new MessageKey("StatusReportMessage", "Comment");
  export const StatusReportFileAlreadyIsAttached: MessageKey = new MessageKey("StatusReportMessage", "StatusReportFileAlreadyIsAttached");
}

export namespace StatusReportOperation {
  export const NewStatusReport : Operations.ConstructSymbol_From<StatusReportEntity, Project.IDomainEntity> = registerSymbol("Operation", "StatusReportOperation.NewStatusReport");
  export const Clone : Operations.ConstructSymbol_From<StatusReportEntity, StatusReportEntity> = registerSymbol("Operation", "StatusReportOperation.Clone");
  export const Save : Operations.ExecuteSymbol<StatusReportEntity> = registerSymbol("Operation", "StatusReportOperation.Save");
  export const RecalculateTimeAndCost : Operations.ExecuteSymbol<StatusReportEntity> = registerSymbol("Operation", "StatusReportOperation.RecalculateTimeAndCost");
  export const GenerateFile : Operations.ExecuteSymbol<StatusReportEntity> = registerSymbol("Operation", "StatusReportOperation.GenerateFile");
  export const SendEmail : Operations.ExecuteSymbol<StatusReportEntity> = registerSymbol("Operation", "StatusReportOperation.SendEmail");
  export const AttachNewestStatusReport : Operations.ExecuteSymbol<Protocol.MeetingProtocolEntity> = registerSymbol("Operation", "StatusReportOperation.AttachNewestStatusReport");
  export const ExportToExcel : Operations.ExecuteSymbol<StatusReportEntity> = registerSymbol("Operation", "StatusReportOperation.ExportToExcel");
  export const Delete : Operations.DeleteSymbol<StatusReportEntity> = registerSymbol("Operation", "StatusReportOperation.Delete");
}

export const StatusReportTemplateEntity: Type<StatusReportTemplateEntity> = new Type<StatusReportTemplateEntity>("StatusReportTemplate");
export interface StatusReportTemplateEntity extends Entities.Entity {
  Type: "StatusReportTemplate";
  domain: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Entities.Entity> | null;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace StatusReportTemplateOperation {
  export const Save : Operations.ExecuteSymbol<StatusReportTemplateEntity> = registerSymbol("Operation", "StatusReportTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatusReportTemplateEntity> = registerSymbol("Operation", "StatusReportTemplateOperation.Delete");
}

export const UserQueryMixin: Type<UserQueryMixin> = new Type<UserQueryMixin>("UserQueryMixin");
export interface UserQueryMixin extends Entities.MixinEntity {
  Type: "UserQueryMixin";
  specialUserQuery: SpecialUserQueryType | null;
}

