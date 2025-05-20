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
}

export namespace FunnelEntryOperation {
  export const Save : Operations.ExecuteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.Save");
  export const Delete : Operations.DeleteSymbol<FunnelEntryEntity> = registerSymbol("Operation", "FunnelEntryOperation.Delete");
}

export const FunnelStatus: EnumType<FunnelStatus> = new EnumType<FunnelStatus>("FunnelStatus");
export type FunnelStatus =
  "Discussions" |
  "Opportunity" |
  "Offer" |
  "Approved";

export const PortfolioEntity: Type<PortfolioEntity> = new Type<PortfolioEntity>("Portfolio");
export interface PortfolioEntity extends Entities.Entity {
  Type: "Portfolio";
  name: string;
  responsible: Entities.Lite<Authorization.UserEntity>;
  projects: Entities.MList<PortfolioProjectEntity>;
}

export namespace PortfolioOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Save");
  export const Delete : Operations.DeleteSymbol<PortfolioEntity> = registerSymbol("Operation", "PortfolioOperation.Delete");
}

export const PortfolioProjectEntity: Type<PortfolioProjectEntity> = new Type<PortfolioProjectEntity>("PortfolioProject");
export interface PortfolioProjectEntity extends Entities.Entity {
  Type: "PortfolioProject";
  project: Entities.Lite<Project.ProjectEntity>;
  priority: ProjectPriority;
  category: Entities.Lite<ProjectCategoryEntity>;
  value: number;
  complexity: number;
}

export namespace PortfolioQuery {
  export const PortfolioProjectStatusReports: QueryKey = new QueryKey("PortfolioQuery", "PortfolioProjectStatusReports");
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

