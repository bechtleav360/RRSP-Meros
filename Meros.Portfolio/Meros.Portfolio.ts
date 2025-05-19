//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Project from '../Meros.Project/Meros.Project'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'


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

export const PotentialProjectEntity: Type<PotentialProjectEntity> = new Type<PotentialProjectEntity>("PotentialProject");
export interface PotentialProjectEntity extends Entities.Entity {
  Type: "PotentialProject";
  customer: Entities.Lite<Customers.CustomerEntity>;
  name: string;
  riskAssessment: Project.ProjectProgressType;
}

export namespace PotentialProjectOperation {
  export const Save : Operations.ExecuteSymbol<PotentialProjectEntity> = registerSymbol("Operation", "PotentialProjectOperation.Save");
  export const Delete : Operations.DeleteSymbol<PotentialProjectEntity> = registerSymbol("Operation", "PotentialProjectOperation.Delete");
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

