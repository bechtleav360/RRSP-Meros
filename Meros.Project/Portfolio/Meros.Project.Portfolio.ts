//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Dashboard from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'
import * as Alerts from '../../../Framework/Extensions/Signum.Alerts/Signum.Alerts'


export const DescriptiveItemEmbedded: Type<DescriptiveItemEmbedded> = new Type<DescriptiveItemEmbedded>("DescriptiveItemEmbedded");
export interface DescriptiveItemEmbedded extends Entities.EmbeddedEntity {
  Type: "DescriptiveItemEmbedded";
  title: string;
  description: string | null;
}

export namespace DomainAlert {
  export const YourDomainWasRemovedFromParentDomain : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "DomainAlert.YourDomainWasRemovedFromParentDomain");
}

export namespace DomainAlertMessage {
  export const YourDomainWasRemovedFromParentDomain: MessageKey = new MessageKey("DomainAlertMessage", "YourDomainWasRemovedFromParentDomain");
}

export const DomainParentEntity: Type<DomainParentEntity> = new Type<DomainParentEntity>("DomainParent");
export interface DomainParentEntity extends Entities.Entity {
  Type: "DomainParent";
  child: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<Project.IDomainEntity>;
}

export namespace DomainParentOperation {
  export const Save : Operations.ExecuteSymbol<DomainParentEntity> = registerSymbol("Operation", "DomainParentOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainParentEntity> = registerSymbol("Operation", "DomainParentOperation.Delete");
}

export const DomainReportingParentEntity: Type<DomainReportingParentEntity> = new Type<DomainReportingParentEntity>("DomainReportingParent");
export interface DomainReportingParentEntity extends Entities.Entity {
  Type: "DomainReportingParent";
  child: Entities.Lite<Project.IDomainEntity>;
  parent: Entities.Lite<Project.IDomainEntity>;
}

export namespace DomainReportingParentOperation {
  export const Save : Operations.ExecuteSymbol<DomainReportingParentEntity> = registerSymbol("Operation", "DomainReportingParentOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainReportingParentEntity> = registerSymbol("Operation", "DomainReportingParentOperation.Delete");
}

export const ManagementOfficeEmbedded: Type<ManagementOfficeEmbedded> = new Type<ManagementOfficeEmbedded>("ManagementOfficeEmbedded");
export interface ManagementOfficeEmbedded extends Entities.EmbeddedEntity {
  Type: "ManagementOfficeEmbedded";
  lead: Entities.Lite<Authorization.UserEntity> | null;
  team: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export const PortfolioEntity: Type<PortfolioEntity> = new Type<PortfolioEntity>("Portfolio");
export interface PortfolioEntity extends Entities.Entity, Project.IDomainEntity {
  Type: "Portfolio";
  name: string;
  state: Project.DomainState;
  type: PortfolioType;
  parentPortfolio: Entities.Lite<PortfolioEntity> | null;
  purpose: string | null;
  strategicAlignment: string | null;
  includedInScope: string | null;
  excludedFromScope: string | null;
  startYear: number | null;
  endYear: number | null;
  steeringCommittee: Entities.MList<PortfolioSteeringCommitteeMemberEmbedded>;
  managementOffice: ManagementOfficeEmbedded | null;
  criticalDependencies: string | null;
  reporting: Entities.MList<DescriptiveItemEmbedded>;
  communicationChannels: Entities.MList<DescriptiveItemEmbedded>;
  responsible: Entities.Lite<Authorization.UserEntity> | null;
  averageDailyRate: number;
  defaultDashboard: Entities.Lite<Dashboard.DashboardEntity> | null;
}

export const PortfolioLiteModel: Type<PortfolioLiteModel> = new Type<PortfolioLiteModel>("PortfolioLiteModel");
export interface PortfolioLiteModel extends Entities.ModelEntity {
  Type: "PortfolioLiteModel";
  name: string;
  type: PortfolioType;
}

export namespace PortfolioMessage {
  export const Overview: MessageKey = new MessageKey("PortfolioMessage", "Overview");
  export const Scope: MessageKey = new MessageKey("PortfolioMessage", "Scope");
  export const ObjectivesAndSuccessCriteria: MessageKey = new MessageKey("PortfolioMessage", "ObjectivesAndSuccessCriteria");
  export const Components: MessageKey = new MessageKey("PortfolioMessage", "Components");
  export const GovernanceStructure: MessageKey = new MessageKey("PortfolioMessage", "GovernanceStructure");
  export const ResourcesAndBudget: MessageKey = new MessageKey("PortfolioMessage", "ResourcesAndBudget");
  export const CommunicationAndReporting: MessageKey = new MessageKey("PortfolioMessage", "CommunicationAndReporting");
  export const Hierarchy: MessageKey = new MessageKey("PortfolioMessage", "Hierarchy");
  export const PlanOverview: MessageKey = new MessageKey("PortfolioMessage", "PlanOverview");
  export const Progress: MessageKey = new MessageKey("PortfolioMessage", "Progress");
  export const ProgramModuleIsNotUsableInProjectDomain: MessageKey = new MessageKey("PortfolioMessage", "ProgramModuleIsNotUsableInProjectDomain");
  export const PortfolioModuleIsOnlyUsableInPortfolioDomain: MessageKey = new MessageKey("PortfolioMessage", "PortfolioModuleIsOnlyUsableInPortfolioDomain");
  export const StartDate: MessageKey = new MessageKey("PortfolioMessage", "StartDate");
  export const EndDate: MessageKey = new MessageKey("PortfolioMessage", "EndDate");
  export const ActivePortfolios: MessageKey = new MessageKey("PortfolioMessage", "ActivePortfolios");
  export const AllocatedBudget: MessageKey = new MessageKey("PortfolioMessage", "AllocatedBudget");
  export const ProjectsCount: MessageKey = new MessageKey("PortfolioMessage", "ProjectsCount");
  export const RunningProjectsCount: MessageKey = new MessageKey("PortfolioMessage", "RunningProjectsCount");
  export const CompletedProjectsCount: MessageKey = new MessageKey("PortfolioMessage", "CompletedProjectsCount");
  export const CannotArchive0BecauseItHasActivePrograms: MessageKey = new MessageKey("PortfolioMessage", "CannotArchive0BecauseItHasActivePrograms");
}

export namespace PortfolioOperation {
  export const Create : Operations.ConstructSymbol_Simple<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Create");
  export const Archive : Operations.ExecuteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Archive");
  export const Reactivate : Operations.ExecuteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Reactivate");
  export const Save : Operations.ExecuteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Save");
  export const Delete : Operations.DeleteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Delete");
}

export namespace PortfolioQuery {
  export const PortfolioProjectStatusReports: QueryKey = new QueryKey("PortfolioQuery", "PortfolioProjectStatusReports");
  export const Domains: QueryKey = new QueryKey("PortfolioQuery", "Domains");
  export const DomainChildren: QueryKey = new QueryKey("PortfolioQuery", "DomainChildren");
}

export const PortfolioSteeringCommitteeMemberEmbedded: Type<PortfolioSteeringCommitteeMemberEmbedded> = new Type<PortfolioSteeringCommitteeMemberEmbedded>("PortfolioSteeringCommitteeMemberEmbedded");
export interface PortfolioSteeringCommitteeMemberEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioSteeringCommitteeMemberEmbedded";
  member: Entities.Lite<Authorization.UserEntity>;
  isManager: boolean;
  isChair: boolean;
}

export const PortfolioType: EnumType<PortfolioType> = new EnumType<PortfolioType>("PortfolioType");
export type PortfolioType =
  "Portfolio" |
  "OrganizationalPortfolio";

export namespace ProjectParentOperation {
  export const DetachFromParent : Operations.ExecuteSymbol<Project.ProjectEntity> = registerSymbol("Operation", "ProjectParentOperation.DetachFromParent");
}

export const ProjectPortfolioMixin: Type<ProjectPortfolioMixin> = new Type<ProjectPortfolioMixin>("ProjectPortfolioMixin");
export interface ProjectPortfolioMixin extends Entities.MixinEntity {
  Type: "ProjectPortfolioMixin";
  parentDomain: Entities.Lite<Project.IDomainEntity> | null;
}

