//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Project from '../Meros.Project/Meros.Project'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Templates from '../../Framework/Extensions/Signum.Mailing/Signum.Mailing.Templates'
import * as Protocol from '../Meros.Protocol/Meros.Protocol'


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

export const MilestoneEmbedded: Type<MilestoneEmbedded> = new Type<MilestoneEmbedded>("MilestoneEmbedded");
export interface MilestoneEmbedded extends Entities.EmbeddedEntity {
  Type: "MilestoneEmbedded";
  milestone: string;
  targetDate: string /*DateOnly*/;
  actualDate: string /*DateOnly*/ | null;
}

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
  responsible: Entities.Lite<Project.IProjectMember>;
  date: string /*DateOnly*/ | null;
  comment: string | null;
}

export const ProjectOverallProgressEmbedded: Type<ProjectOverallProgressEmbedded> = new Type<ProjectOverallProgressEmbedded>("ProjectOverallProgressEmbedded");
export interface ProjectOverallProgressEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectOverallProgressEmbedded";
  status: Project.ProjectProgressType;
  progress: number;
  comment: string;
}

export const ProjectProgressStatusEmbedded: Type<ProjectProgressStatusEmbedded> = new Type<ProjectProgressStatusEmbedded>("ProjectProgressStatusEmbedded");
export interface ProjectProgressStatusEmbedded extends Entities.EmbeddedEntity {
  Type: "ProjectProgressStatusEmbedded";
  status: Project.ProjectProgressType;
  lastStatus: Project.ProjectProgressType;
  comment: string | null;
  tempReportingLastStatus: Project.ProjectProgressType | null;
  tempReportingStatus: Project.ProjectProgressType | null;
  tempReportingComment: string | null;
  tempReportingReason: string | null;
}

export const ProjectProjectStatusReportMixin: Type<ProjectProjectStatusReportMixin> = new Type<ProjectProjectStatusReportMixin>("ProjectProjectStatusReportMixin");
export interface ProjectProjectStatusReportMixin extends Entities.MixinEntity {
  Type: "ProjectProjectStatusReportMixin";
  statusReportEmailTemplate: Entities.Lite<Templates.EmailTemplateEntity> | null;
}

export const ProjectStatusReportEntity: Type<ProjectStatusReportEntity> = new Type<ProjectStatusReportEntity>("ProjectStatusReport");
export interface ProjectStatusReportEntity extends Entities.Entity {
  Type: "ProjectStatusReport";
  reportDate: string /*DateOnly*/;
  project: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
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
  pendingDecisions: Entities.MList<PendingDecisionEmbedded>;
  generatedFile: Files.FilePathEmbedded | null;
  addOrderPositionsToReport: boolean;
  includeNonBillableOrderPositions: boolean;
}

export namespace ProjectStatusReportFileType {
  export const ProjectStatusReport : Files.FileTypeSymbol = registerSymbol("FileType", "ProjectStatusReportFileType.ProjectStatusReport");
}

export namespace ProjectStatusReportMessage {
  export const ProjectStatusOverview: MessageKey = new MessageKey("ProjectStatusReportMessage", "ProjectStatusOverview");
  export const KeyProjectIndicators: MessageKey = new MessageKey("ProjectStatusReportMessage", "KeyProjectIndicators");
  export const TopRisksAndIssues: MessageKey = new MessageKey("ProjectStatusReportMessage", "TopRisksAndIssues");
  export const RecentMilestones: MessageKey = new MessageKey("ProjectStatusReportMessage", "RecentMilestones");
  export const KeyIndicator: MessageKey = new MessageKey("ProjectStatusReportMessage", "KeyIndicator");
  export const ImportantActivitiesInTheLastTwoWeeks: MessageKey = new MessageKey("ProjectStatusReportMessage", "ImportantActivitiesInTheLastTwoWeeks");
  export const ImportantActivitiesInTheNextTwoWeeks: MessageKey = new MessageKey("ProjectStatusReportMessage", "ImportantActivitiesInTheNextTwoWeeks");
  export const PendingDecisionsOpenItemsInformation: MessageKey = new MessageKey("ProjectStatusReportMessage", "PendingDecisionsOpenItemsInformation");
  export const InvalidPresentationFormat: MessageKey = new MessageKey("ProjectStatusReportMessage", "InvalidPresentationFormat");
  export const AlternativeTextFor0IsNotSet: MessageKey = new MessageKey("ProjectStatusReportMessage", "AlternativeTextFor0IsNotSet");
  export const ProgressFromLast: MessageKey = new MessageKey("ProjectStatusReportMessage", "ProgressFromLast");
  export const ReportTemplate: MessageKey = new MessageKey("ProjectStatusReportMessage", "ReportTemplate");
  export const LastProjectStatusReport: MessageKey = new MessageKey("ProjectStatusReportMessage", "LastProjectStatusReport");
  export const FirstAssignATemplateToThisProject: MessageKey = new MessageKey("ProjectStatusReportMessage", "FirstAssignATemplateToThisProject");
  export const NoComment: MessageKey = new MessageKey("ProjectStatusReportMessage", "NoComment");
  export const Next: MessageKey = new MessageKey("ProjectStatusReportMessage", "Next");
  export const Previous: MessageKey = new MessageKey("ProjectStatusReportMessage", "Previous");
  export const ReportDate: MessageKey = new MessageKey("ProjectStatusReportMessage", "ReportDate");
  export const ImportFromProjectRisks: MessageKey = new MessageKey("ProjectStatusReportMessage", "ImportFromProjectRisks");
  export const ImportFromMilestones: MessageKey = new MessageKey("ProjectStatusReportMessage", "ImportFromMilestones");
  export const ImportFromProtocolPoints: MessageKey = new MessageKey("ProjectStatusReportMessage", "ImportFromProtocolPoints");
  export const ThereIsNotAnyProjectStatusReportForThisProject: MessageKey = new MessageKey("ProjectStatusReportMessage", "ThereIsNotAnyProjectStatusReportForThisProject");
  export const PleaseFirstGenerateTheReportFile: MessageKey = new MessageKey("ProjectStatusReportMessage", "PleaseFirstGenerateTheReportFile");
  export const ProjectStatusReportEmailTemplateIsNotConfigured: MessageKey = new MessageKey("ProjectStatusReportMessage", "ProjectStatusReportEmailTemplateIsNotConfigured");
  export const TheProjectStatusReportFileIsNotGenerated: MessageKey = new MessageKey("ProjectStatusReportMessage", "TheProjectStatusReportFileIsNotGenerated");
  export const ProjectStatusReportTemplateNotFound: MessageKey = new MessageKey("ProjectStatusReportMessage", "ProjectStatusReportTemplateNotFound");
  export const NoReportFound: MessageKey = new MessageKey("ProjectStatusReportMessage", "NoReportFound");
  export const ProjectNotUpdated: MessageKey = new MessageKey("ProjectStatusReportMessage", "ProjectNotUpdated");
  export const UpdateInTheFutureAvailable: MessageKey = new MessageKey("ProjectStatusReportMessage", "UpdateInTheFutureAvailable");
  export const LastReportDate0: MessageKey = new MessageKey("ProjectStatusReportMessage", "LastReportDate0");
  export const AggregateChildrens: MessageKey = new MessageKey("ProjectStatusReportMessage", "AggregateChildrens");
  export const Reason: MessageKey = new MessageKey("ProjectStatusReportMessage", "Reason");
}

export namespace ProjectStatusReportOperation {
  export const NewStatusReportFromProject : Operations.ConstructSymbol_From<ProjectStatusReportEntity, Project.ProjectEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.NewStatusReportFromProject");
  export const Clone : Operations.ConstructSymbol_From<ProjectStatusReportEntity, ProjectStatusReportEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.Clone");
  export const Save : Operations.ExecuteSymbol<ProjectStatusReportEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.Save");
  export const RecalculateTimeAndCost : Operations.ExecuteSymbol<ProjectStatusReportEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.RecalculateTimeAndCost");
  export const Generate : Operations.ExecuteSymbol<ProjectStatusReportEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.Generate");
  export const SendEmail : Operations.ExecuteSymbol<ProjectStatusReportEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.SendEmail");
  export const AddProjectStatusReport : Operations.ExecuteSymbol<Protocol.MeetingProtocolEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.AddProjectStatusReport");
  export const Delete : Operations.DeleteSymbol<ProjectStatusReportEntity> = registerSymbol("Operation", "ProjectStatusReportOperation.Delete");
}

export const ProjectStatusReportTemplateEntity: Type<ProjectStatusReportTemplateEntity> = new Type<ProjectStatusReportTemplateEntity>("ProjectStatusReportTemplate");
export interface ProjectStatusReportTemplateEntity extends Entities.Entity {
  Type: "ProjectStatusReportTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  customer: Entities.Lite<Customers.CustomerEntity> | null;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ProjectStatusReportTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectStatusReportTemplateEntity> = registerSymbol("Operation", "ProjectStatusReportTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectStatusReportTemplateEntity> = registerSymbol("Operation", "ProjectStatusReportTemplateOperation.Delete");
}

export const RiskOrIssueEmbedded: Type<RiskOrIssueEmbedded> = new Type<RiskOrIssueEmbedded>("RiskOrIssueEmbedded");
export interface RiskOrIssueEmbedded extends Entities.EmbeddedEntity {
  Type: "RiskOrIssueEmbedded";
  type: RiskOrIssueType;
  riskOrIssue: string;
  mitigationMeasure: string;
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
  "ProjectStatusReport";

export const UserQueryMixin: Type<UserQueryMixin> = new Type<UserQueryMixin>("UserQueryMixin");
export interface UserQueryMixin extends Entities.MixinEntity {
  Type: "UserQueryMixin";
  specialUserQuery: SpecialUserQueryType | null;
}

