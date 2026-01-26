//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Tasks from '../../Meros.Tasks/Meros.Tasks'
import * as RASCI from '../../Meros.PlanningProject/RASCI/Meros.PlanningProject.RASCI'

import { FilterOption } from '@framework/Search';

export interface TaskFilterModel {
   extraFilterOptions: FilterOption[];
}

export const MoodLevel: EnumType<MoodLevel> = new EnumType<MoodLevel>("MoodLevel");
export type MoodLevel =
  "Great" |
  "Good" |
  "SoSo" |
  "Bad" |
  "Worst";

export const ProjectSprintMixin: Type<ProjectSprintMixin> = new Type<ProjectSprintMixin>("ProjectSprintMixin");
export interface ProjectSprintMixin extends Entities.MixinEntity {
  Type: "ProjectSprintMixin";
  sprintSetting: SprintConfigurationEmbedded | null;
  importantLinks: string | null;
  projectValues: string | null;
  projectRules: string | null;
}

export const ProjectTeamEntity: Type<ProjectTeamEntity> = new Type<ProjectTeamEntity>("ProjectTeam");
export interface ProjectTeamEntity extends Entities.Entity {
  Type: "ProjectTeam";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  color: string | null;
  members: Entities.MList<Entities.Lite<Project.MemberEntity>>;
}

export namespace ProjectTeamOperation {
  export const Save : Operations.ExecuteSymbol<ProjectTeamEntity> = registerSymbol("Operation", "ProjectTeamOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectTeamEntity> = registerSymbol("Operation", "ProjectTeamOperation.Delete");
}

export const ProjectTopicEntity: Type<ProjectTopicEntity> = new Type<ProjectTopicEntity>("ProjectTopic");
export interface ProjectTopicEntity extends Entities.Entity {
  Type: "ProjectTopic";
  project: Entities.Lite<Project.ProjectEntity>;
  topicStorage: string | null;
  fines: string | null;
}

export namespace ProjectTopicOperation {
  export const Save : Operations.ExecuteSymbol<ProjectTopicEntity> = registerSymbol("Operation", "ProjectTopicOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectTopicEntity> = registerSymbol("Operation", "ProjectTopicOperation.Delete");
}

export const SprintConfigurationEmbedded: Type<SprintConfigurationEmbedded> = new Type<SprintConfigurationEmbedded>("SprintConfigurationEmbedded");
export interface SprintConfigurationEmbedded extends Entities.EmbeddedEntity {
  Type: "SprintConfigurationEmbedded";
  duration: number;
  startDate: string /*DateOnly*/;
}

export const SprintDayEntity: Type<SprintDayEntity> = new Type<SprintDayEntity>("SprintDay");
export interface SprintDayEntity extends Entities.Entity {
  Type: "SprintDay";
  sprint: Entities.Lite<SprintEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  mood: MoodLevel;
  tasks: Entities.MList<Entities.Lite<Tasks.TaskEntity>>;
  isWeeklyGoal: boolean;
}

export namespace SprintDayOperation {
  export const Save : Operations.ExecuteSymbol<SprintDayEntity> = registerSymbol("Operation", "SprintDayOperation.Save");
  export const Delete : Operations.DeleteSymbol<SprintDayEntity> = registerSymbol("Operation", "SprintDayOperation.Delete");
}

export const SprintEntity: Type<SprintEntity> = new Type<SprintEntity>("Sprint");
export interface SprintEntity extends Entities.Entity {
  Type: "Sprint";
  project: Entities.Lite<Project.ProjectEntity>;
  number: number;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  lockedWeeks: Entities.MList<SprintWeekEntity>;
}

export const SprintFilterModel: Type<SprintFilterModel> = new Type<SprintFilterModel>("SprintFilterModel");
export interface SprintFilterModel extends Entities.ModelEntity {
  Type: "SprintFilterModel";
  sprint: Entities.Lite<SprintEntity> | null;
  member: Entities.Lite<Project.MemberEntity> | null;
  team: Entities.Lite<ProjectTeamEntity> | null;
  role: Entities.Lite<RASCI.RASCIRoleEntity> | null;
  task: string | null;
}

export namespace SprintMessage {
  export const Week0: MessageKey = new MessageKey("SprintMessage", "Week0");
  export const Person: MessageKey = new MessageKey("SprintMessage", "Person");
  export const WeeklyTarget: MessageKey = new MessageKey("SprintMessage", "WeeklyTarget");
  export const SelectTask: MessageKey = new MessageKey("SprintMessage", "SelectTask");
  export const CreateNewTask: MessageKey = new MessageKey("SprintMessage", "CreateNewTask");
  export const SelectParentTask: MessageKey = new MessageKey("SprintMessage", "SelectParentTask");
  export const SprintHUB: MessageKey = new MessageKey("SprintMessage", "SprintHUB");
  export const ProjectSprintConfigurationIsEmpty: MessageKey = new MessageKey("SprintMessage", "ProjectSprintConfigurationIsEmpty");
  export const OnlyWorkingDaysOfTheWeekCanBeSelected: MessageKey = new MessageKey("SprintMessage", "OnlyWorkingDaysOfTheWeekCanBeSelected");
  export const WhatResultsDidYouAchieveCompleteYesterday: MessageKey = new MessageKey("SprintMessage", "WhatResultsDidYouAchieveCompleteYesterday");
  export const WhatResultsAreYouAchievingToday: MessageKey = new MessageKey("SprintMessage", "WhatResultsAreYouAchievingToday");
  export const WhatProblemsAreYouCurrentlyAffectedByOrDoYouSeeInTheFuture: MessageKey = new MessageKey("SprintMessage", "WhatProblemsAreYouCurrentlyAffectedByOrDoYouSeeInTheFuture");
  export const HowIsYourMotivationToday: MessageKey = new MessageKey("SprintMessage", "HowIsYourMotivationToday");
  export const ActionTracker: MessageKey = new MessageKey("SprintMessage", "ActionTracker");
  export const Lock: MessageKey = new MessageKey("SprintMessage", "Lock");
  export const UnLock: MessageKey = new MessageKey("SprintMessage", "UnLock");
  export const Previous: MessageKey = new MessageKey("SprintMessage", "Previous");
  export const Next: MessageKey = new MessageKey("SprintMessage", "Next");
  export const RemoveTask: MessageKey = new MessageKey("SprintMessage", "RemoveTask");
}

export namespace SprintOperation {
  export const CreateSprintFromProject : Operations.ConstructSymbol_From<SprintEntity, Project.ProjectEntity> = registerSymbol("Operation", "SprintOperation.CreateSprintFromProject");
  export const Save : Operations.ExecuteSymbol<SprintEntity> = registerSymbol("Operation", "SprintOperation.Save");
  export const Delete : Operations.DeleteSymbol<SprintEntity> = registerSymbol("Operation", "SprintOperation.Delete");
}

export const SprintWeekEntity: Type<SprintWeekEntity> = new Type<SprintWeekEntity>("SprintWeek");
export interface SprintWeekEntity extends Entities.Entity {
  Type: "SprintWeek";
  sprint: Entities.Lite<SprintEntity>;
  order: number;
  weekNumber: number;
}

export namespace SprintWeekOperation {
  export const Save : Operations.ExecuteSymbol<SprintWeekEntity> = registerSymbol("Operation", "SprintWeekOperation.Save");
  export const Delete : Operations.DeleteSymbol<SprintWeekEntity> = registerSymbol("Operation", "SprintWeekOperation.Delete");
}

export const TaskFilterModel: Type<TaskFilterModel> = new Type<TaskFilterModel>("TaskFilterModel");
export interface TaskFilterModel extends Entities.ModelEntity {
  Type: "TaskFilterModel";
  project: Entities.Lite<Project.ProjectEntity>;
  search: string | null;
  column: Entities.Lite<Tasks.ColumnEntity> | null;
}

