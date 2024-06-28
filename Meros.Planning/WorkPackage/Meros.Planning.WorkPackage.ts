//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as PSC from '../PSC/Meros.Planning.PSC'
import * as Base from '../Base/Meros.Planning.Base'
import * as Risk from '../../Meros.Risk/Meros.Risk'

export interface ProjectWorkPackageEntity {
  saving?: Promise<void> | "saved" | "error";
}

export const ProjectWorkPackageEntity = new Type<ProjectWorkPackageEntity>("ProjectWorkPackage");
export interface ProjectWorkPackageEntity extends Entities.Entity, PSC.IProjectScope {
  Type: "ProjectWorkPackage";
  project: Entities.Lite<Project.ProjectEntity>;
  parent: Entities.Lite<ProjectWorkPackageEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  purpose: string | null;
  requirements: Entities.MList<PSC.ProjectRequirementEntity>;
  minimumEffort: number | null;
  riskDrivenEffort: number | null;
  plannedEffort: number | null;
  assignedTo: Entities.Lite<Base.PlanningRoleEntity> | null;
  deliverables: Entities.MList<PSC.ProjectDeliverableEntity>;
  type: WorkPackageType | null;
  sprintNumber: number | null;
  weekNumber: number | null;
  prerequisites: Entities.MList<Entities.Lite<ProjectWorkPackageEntity>>;
  risks: Entities.MList<Entities.Lite<Risk.ProjectRiskEntity>>;
  startDate: string /*DateOnly*/ | null;
  endDate: string /*DateOnly*/ | null;
}

export module ProjectWorkPackageOperation {
  export const Save : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.Move");
  export const SavePlanning : Operations.ExecuteSymbol<Project.ProjectEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.SavePlanning");
  export const Delete : Operations.DeleteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.Delete");
}

export const SavePlanModel = new Type<SavePlanModel>("SavePlanModel");
export interface SavePlanModel extends Entities.ModelEntity {
  Type: "SavePlanModel";
  workPackage: Entities.Lite<ProjectWorkPackageEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export const WorkPackageConfigurationEntity = new Type<WorkPackageConfigurationEntity>("WorkPackageConfiguration");
export interface WorkPackageConfigurationEntity extends Entities.Entity {
  Type: "WorkPackageConfiguration";
  project: Entities.Lite<Project.ProjectEntity>;
  workingDaysPerWeek: number;
  weeksPerSprint: number;
  startDate: string /*DateOnly*/ | null;
  planTolerance: number;
  riskDrivenEffortWeight: number;
  hideWeekNumber: boolean;
  hidePastSprints: boolean;
}

export module WorkPackageConfigurationOperation {
  export const Create : Operations.ConstructSymbol_Simple<WorkPackageConfigurationEntity> = registerSymbol("Operation", "WorkPackageConfigurationOperation.Create");
  export const Save : Operations.ExecuteSymbol<WorkPackageConfigurationEntity> = registerSymbol("Operation", "WorkPackageConfigurationOperation.Save");
  export const Delete : Operations.DeleteSymbol<WorkPackageConfigurationEntity> = registerSymbol("Operation", "WorkPackageConfigurationOperation.Delete");
}

export module WorkPackageMessage {
  export const WorkPackages = new MessageKey("WorkPackageMessage", "WorkPackages");
  export const Sprint0From1To2 = new MessageKey("WorkPackageMessage", "Sprint0From1To2");
  export const WorkPackageDiagramm = new MessageKey("WorkPackageMessage", "WorkPackageDiagramm");
  export const CycleDetectedInPredecessors = new MessageKey("WorkPackageMessage", "CycleDetectedInPredecessors");
  export const Expand = new MessageKey("WorkPackageMessage", "Expand");
  export const Collapse = new MessageKey("WorkPackageMessage", "Collapse");
  export const SecondRenderMode = new MessageKey("WorkPackageMessage", "SecondRenderMode");
  export const For0RoleIsNotAssigned = new MessageKey("WorkPackageMessage", "For0RoleIsNotAssigned");
  export const For0InWeek1ThereIsNotEnoughResourceToAllocate = new MessageKey("WorkPackageMessage", "For0InWeek1ThereIsNotEnoughResourceToAllocate");
  export const For0PlannedEffortIsNotSet = new MessageKey("WorkPackageMessage", "For0PlannedEffortIsNotSet");
  export const SavePlanning = new MessageKey("WorkPackageMessage", "SavePlanning");
  export const Summary = new MessageKey("WorkPackageMessage", "Summary");
  export const PlanningDataIsNotCompletedFirstSavePlanningInTheWorkPackageDiagram = new MessageKey("WorkPackageMessage", "PlanningDataIsNotCompletedFirstSavePlanningInTheWorkPackageDiagram");
  export const Duration = new MessageKey("WorkPackageMessage", "Duration");
  export const RequiredCapacity = new MessageKey("WorkPackageMessage", "RequiredCapacity");
  export const AssignedCapacityPD = new MessageKey("WorkPackageMessage", "AssignedCapacityPD");
  export const AllocatedCapacityPD = new MessageKey("WorkPackageMessage", "AllocatedCapacityPD");
  export const NumberOfIterations = new MessageKey("WorkPackageMessage", "NumberOfIterations");
  export const NumberOfWorkPackages = new MessageKey("WorkPackageMessage", "NumberOfWorkPackages");
  export const RoleName = new MessageKey("WorkPackageMessage", "RoleName");
  export const NotAssignedToAnyRole = new MessageKey("WorkPackageMessage", "NotAssignedToAnyRole");
  export const EndDateWithBuffer0 = new MessageKey("WorkPackageMessage", "EndDateWithBuffer0");
  export const PD = new MessageKey("WorkPackageMessage", "PD");
  export const Percent = new MessageKey("WorkPackageMessage", "Percent");
  export const NumberOfServices = new MessageKey("WorkPackageMessage", "NumberOfServices");
  export const ProjectSummary = new MessageKey("WorkPackageMessage", "ProjectSummary");
}

export const WorkPackageType = new EnumType<WorkPackageType>("WorkPackageType");
export type WorkPackageType =
  "Epic" |
  "Story" |
  "Task";

