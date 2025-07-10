//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


export const FunnelEntryEntity: Type<FunnelEntryEntity> = new Type<FunnelEntryEntity>("FunnelEntry");
export interface FunnelEntryEntity extends Entities.Entity {
  Type: "FunnelEntry";
  customer: string;
  name: string;
  status: FunnelStatus;
  riskAssessment: Project.ProjectProgressType;
  priority: ProjectPriority;
}

export namespace FunnelEntryOperation {
  export const Save : Operations.ExecuteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.Save");
  export const MoveToProject : Operations.ExecuteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.MoveToProject");
  export const Delete : Operations.DeleteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.Delete");
}

export namespace FunnelMessage {
  export const IsNotAllowedOnStatus0: MessageKey = new MessageKey("FunnelMessage", "IsNotAllowedOnStatus0");
}

export const FunnelStatus: EnumType<FunnelStatus> = new EnumType<FunnelStatus>("FunnelStatus");
export type FunnelStatus =
  "Discussions" |
  "Opportunity" |
  "Offer" |
  "Approved";

export const PortfolioDirectingGroupEntity: Type<PortfolioDirectingGroupEntity> = new Type<PortfolioDirectingGroupEntity>("PortfolioDirectingGroup");
export interface PortfolioDirectingGroupEntity extends Entities.Entity {
  Type: "PortfolioDirectingGroup";
  unique: boolean;
  members: Entities.MList<PortfolioDirectingGroupMemberEmbedded>;
}

export const PortfolioDirectingGroupMemberEmbedded: Type<PortfolioDirectingGroupMemberEmbedded> = new Type<PortfolioDirectingGroupMemberEmbedded>("PortfolioDirectingGroupMemberEmbedded");
export interface PortfolioDirectingGroupMemberEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioDirectingGroupMemberEmbedded";
  member: Entities.Lite<Authorization.UserEntity>;
  isChair: boolean;
}

export namespace PortfolioDirectingGroupOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioDirectingGroupEntity> = registerSymbol("Operation", "PortfolioDirectingGroupOperation.Save");
}

export const PortfolioEntity: Type<PortfolioEntity> = new Type<PortfolioEntity>("Portfolio");
export interface PortfolioEntity extends Entities.Entity, Project.IProjectRisk {
  Type: "Portfolio";
  name: string;
  responsible: Entities.Lite<Authorization.UserEntity>;
  averageDailyRate: number;
  projects: Entities.MList<PortfolioProjectEmbedded>;
  steeringCommittee: Entities.MList<PortfolioSteeringCommitteeMemberEmbedded>;
}

export namespace PortfolioOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Save");
  export const Delete : Operations.DeleteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Delete");
}

export const PortfolioProjectEmbedded: Type<PortfolioProjectEmbedded> = new Type<PortfolioProjectEmbedded>("PortfolioProjectEmbedded");
export interface PortfolioProjectEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioProjectEmbedded";
  project: Entities.Lite<Entities.Entity>;
  priority: ProjectPriority;
  category: Entities.Lite<ProjectCategoryEntity>;
  value: number;
  complexity: number;
}

export namespace PortfolioQuery {
  export const PortfolioProjectStatusReports: QueryKey = new QueryKey("PortfolioQuery", "PortfolioProjectStatusReports");
}

export const PortfolioSteeringCommitteeMemberEmbedded: Type<PortfolioSteeringCommitteeMemberEmbedded> = new Type<PortfolioSteeringCommitteeMemberEmbedded>("PortfolioSteeringCommitteeMemberEmbedded");
export interface PortfolioSteeringCommitteeMemberEmbedded extends Entities.EmbeddedEntity {
  Type: "PortfolioSteeringCommitteeMemberEmbedded";
  member: Entities.Lite<Authorization.UserEntity>;
  isChair: boolean;
  isManager: boolean;
}

export const ProjectCategoryEntity: Type<ProjectCategoryEntity> = new Type<ProjectCategoryEntity>("ProjectCategory");
export interface ProjectCategoryEntity extends Entities.Entity {
  Type: "ProjectCategory";
  name: string;
}

export namespace ProjectCategoryOperation {
  export const Save : Operations.ExecuteSymbol<ProjectCategoryEntity> = registerSymbol("Operation", "ProjectCategoryOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectCategoryEntity> = registerSymbol("Operation", "ProjectCategoryOperation.Delete");
}

export const ProjectPriority: EnumType<ProjectPriority> = new EnumType<ProjectPriority>("ProjectPriority");
export type ProjectPriority =
  "Low" |
  "Medium" |
  "High";

