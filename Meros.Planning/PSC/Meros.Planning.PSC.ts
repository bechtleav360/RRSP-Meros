//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Risk from '../../Meros.Risk/Meros.Risk'
import * as Roadmap from '../../Meros.Roadmap/Meros.Roadmap'


export const AssumptionStatus = new EnumType<AssumptionStatus>("AssumptionStatus");
export type AssumptionStatus =
  "Open" |
  "InProgress" |
  "Done" |
  "OnHold";

export const EstimationSizeEntity = new Type<EstimationSizeEntity>("EstimationSize");
export interface EstimationSizeEntity extends Entities.Entity {
  Type: "EstimationSize";
  name: string;
  min: number;
  max: number;
}

export interface IProjectScope extends Entities.Entity {
  project: Entities.Lite<Project.ProjectEntity>;
  parent: Entities.Lite<IProjectScope> | null;
  routeId: string | null;
  title: string;
}

export const ProjectAssumptionEntity = new Type<ProjectAssumptionEntity>("ProjectAssumption");
export interface ProjectAssumptionEntity extends Entities.Entity {
  Type: "ProjectAssumption";
  project: Entities.Lite<Project.ProjectEntity>;
  number: number | null;
  title: string;
  description: string | null;
  validatedBy: Entities.Lite<Project.IProjectMember> | null;
  deadline: string /*DateOnly*/ | null;
  validationStatus: AssumptionStatus | null;
  otherInformation: string | null;
  isRisk: boolean;
  risk: Entities.Lite<Risk.ProjectRiskEntity> | null;
}

export module ProjectAssumptionOperation {
  export const CreateRiskFromAssumption : Operations.ConstructSymbol_From<Risk.ProjectRiskEntity, ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.CreateRiskFromAssumption");
  export const Save : Operations.ExecuteSymbol<ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectAssumptionEntity> = registerSymbol("Operation", "ProjectAssumptionOperation.Delete");
}

export const ProjectConstrainEntity = new Type<ProjectConstrainEntity>("ProjectConstrain");
export interface ProjectConstrainEntity extends Entities.Entity {
  Type: "ProjectConstrain";
  project: Entities.Lite<Project.ProjectEntity>;
  number: number | null;
  title: string;
  description: string | null;
  owner: Entities.Lite<Project.IProjectMember> | null;
  otherInformaiton: string | null;
  isEvent: boolean;
  eventDate: string /*DateOnly*/ | null;
  event: Entities.Lite<Roadmap.EventEntity> | null;
}

export module ProjectConstrainOperation {
  export const Save : Operations.ExecuteSymbol<ProjectConstrainEntity> = registerSymbol("Operation", "ProjectConstrainOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectConstrainEntity> = registerSymbol("Operation", "ProjectConstrainOperation.Delete");
}

export const ProjectGoalEntity = new Type<ProjectGoalEntity>("ProjectGoal");
export interface ProjectGoalEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectGoal";
  project: Entities.Lite<Project.ProjectEntity>;
  parent: Entities.Lite<IProjectScope> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  keyResults: string | null;
  deadline: string /*DateOnly*/ | null;
  acceptedBy: Entities.Lite<Project.IProjectMember> | null;
  otherInformation: string | null;
}

export module ProjectGoalOperation {
  export const Save : Operations.ExecuteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectGoalEntity> = registerSymbol("Operation", "ProjectGoalOperation.Delete");
}

export const ProjectRequirementEntity = new Type<ProjectRequirementEntity>("ProjectRequirement");
export interface ProjectRequirementEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectRequirement";
  project: Entities.Lite<Project.ProjectEntity>;
  parent: Entities.Lite<IProjectScope> | null;
  routeId: string | null;
  inOut: RequirementScope;
  origin: RequirementOrigin;
  isFunctional: boolean;
  title: string;
  targetGoals: Entities.MList<Entities.Lite<ProjectGoalEntity>>;
  estimation: EstimationSizeEntity | null;
  order: number | null;
  description: string | null;
  testCase: string | null;
  ideal: string | null;
  goal: string | null;
  minimum: string | null;
}

export module ProjectRequirementOperation {
  export const Save : Operations.ExecuteSymbol<ProjectRequirementEntity> = registerSymbol("Operation", "ProjectRequirementOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectRequirementEntity> = registerSymbol("Operation", "ProjectRequirementOperation.Delete");
}

export const ProjectServiceEntity = new Type<ProjectServiceEntity>("ProjectService");
export interface ProjectServiceEntity extends Entities.Entity, IProjectScope {
  Type: "ProjectService";
  project: Entities.Lite<Project.ProjectEntity>;
  parent: Entities.Lite<IProjectScope> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  owner: Entities.Lite<Project.IProjectMember> | null;
  estimation: number | null;
  otherInformation: string | null;
}

export module ProjectServiceMessage {
  export const PD = new MessageKey("ProjectServiceMessage", "PD");
  export const CalculateEstimation = new MessageKey("ProjectServiceMessage", "CalculateEstimation");
}

export module ProjectServiceOperation {
  export const Save : Operations.ExecuteSymbol<ProjectServiceEntity> = registerSymbol("Operation", "ProjectServiceOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectServiceEntity> = registerSymbol("Operation", "ProjectServiceOperation.Delete");
}

export module PSCMessage {
  export const ProjectScopeCatalogue = new MessageKey("PSCMessage", "ProjectScopeCatalogue");
  export const ExpandAll = new MessageKey("PSCMessage", "ExpandAll");
  export const CollapseAll = new MessageKey("PSCMessage", "CollapseAll");
  export const PleaseConfirmYouWantToDeleteNode0WithAllSubNodes = new MessageKey("PSCMessage", "PleaseConfirmYouWantToDeleteNode0WithAllSubNodes");
}

export module RequirementMessage {
  export const Minimum = new MessageKey("RequirementMessage", "Minimum");
  export const Maximum = new MessageKey("RequirementMessage", "Maximum");
  export const PlanValue = new MessageKey("RequirementMessage", "PlanValue");
  export const RiskFactor = new MessageKey("RequirementMessage", "RiskFactor");
}

export const RequirementOrigin = new EnumType<RequirementOrigin>("RequirementOrigin");
export type RequirementOrigin =
  "Customer" |
  "Internal" |
  "Quality";

export const RequirementScope = new EnumType<RequirementScope>("RequirementScope");
export type RequirementScope =
  "IN" |
  "OUT";

export const ServiceEstimationModel = new Type<ServiceEstimationModel>("ServiceEstimationModel");
export interface ServiceEstimationModel extends Entities.ModelEntity {
  Type: "ServiceEstimationModel";
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  numberOfWeeks: number;
  hoursPerWeek: number;
  totalValue: number;
}

export module SizeOperation {
  export const Save : Operations.ExecuteSymbol<EstimationSizeEntity> = registerSymbol("Operation", "SizeOperation.Save");
  export const Delete : Operations.DeleteSymbol<EstimationSizeEntity> = registerSymbol("Operation", "SizeOperation.Delete");
}

