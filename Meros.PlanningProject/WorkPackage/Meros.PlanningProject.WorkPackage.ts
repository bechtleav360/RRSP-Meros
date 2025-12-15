//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as PSC from '../PSC/Meros.PlanningProject.PSC'
import * as Base from '../Base/Meros.PlanningProject.Base'
import * as Risk from '../../Meros.Risk/Meros.Risk'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Protocol from '../../Meros.Protocol/Meros.Protocol'
import * as Word from '../../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Tasks from '../../Meros.Tasks/Meros.Tasks'

export interface ProjectWorkPackageEntity {
  saving?: Promise<void> | "saved" | "error";
}

export const EventEntity: Type<EventEntity> = new Type<EventEntity>("Event");
export interface EventEntity extends Entities.Entity {
  Type: "Event";
  project: Entities.Lite<Project.ProjectEntity>;
  date: string /*DateOnly*/;
  name: string;
  color: string | null;
  description: string | null;
}

export namespace EventOperation {
  export const Save : Operations.ExecuteSymbol<EventEntity> = registerSymbol("Operation", "EventOperation.Save");
  export const Delete : Operations.DeleteSymbol<EventEntity> = registerSymbol("Operation", "EventOperation.Delete");
}

export const PlanBaselineEntity: Type<PlanBaselineEntity> = new Type<PlanBaselineEntity>("PlanBaseline");
export interface PlanBaselineEntity extends Entities.Entity {
  Type: "PlanBaseline";
  projectPlan: Entities.Lite<ProjectPlanEntity>;
  date: string /*DateTime*/;
  name: string;
  version: number;
}

export namespace PlanBaselineOperation {
  export const Create : Operations.ConstructSymbol_From<PlanBaselineEntity, ProjectPlanEntity> = registerSymbol("Operation", "PlanBaselineOperation.Create");
  export const Save : Operations.ExecuteSymbol<PlanBaselineEntity> = registerSymbol("Operation", "PlanBaselineOperation.Save");
  export const Delete : Operations.DeleteSymbol<PlanBaselineEntity> = registerSymbol("Operation", "PlanBaselineOperation.Delete");
}

export const PlanLevel: EnumType<PlanLevel> = new EnumType<PlanLevel>("PlanLevel");
export type PlanLevel =
  "OrganizationalPortfolio" |
  "Portfolio" |
  "Program" |
  "Project" |
  "Epic" |
  "UseCase" |
  "Task" |
  "SubTask";

export const PlanLevelColorConfigEntity: Type<PlanLevelColorConfigEntity> = new Type<PlanLevelColorConfigEntity>("PlanLevelColorConfig");
export interface PlanLevelColorConfigEntity extends Entities.Entity {
  Type: "PlanLevelColorConfig";
  level: PlanLevel;
  colorHex: string;
}

export namespace PlanLevelColorConfigOperation {
  export const Save : Operations.ExecuteSymbol<PlanLevelColorConfigEntity> = registerSymbol("Operation", "PlanLevelColorConfigOperation.Save");
}

export namespace PlannerHelpMessage {
  export const ControlHelp: MessageKey = new MessageKey("PlannerHelpMessage", "ControlHelp");
  export const TimeLine: MessageKey = new MessageKey("PlannerHelpMessage", "TimeLine");
  export const ControllingTheTimeline: MessageKey = new MessageKey("PlannerHelpMessage", "ControllingTheTimeline");
  export const ChangingTheView: MessageKey = new MessageKey("PlannerHelpMessage", "ChangingTheView");
  export const MovingTheTimeline: MessageKey = new MessageKey("PlannerHelpMessage", "MovingTheTimeline");
  export const AdditionalElements: MessageKey = new MessageKey("PlannerHelpMessage", "AdditionalElements");
  export const TimeLineDisplayIntro0: MessageKey = new MessageKey("PlannerHelpMessage", "TimeLineDisplayIntro0");
  export const TheTimeLineViewCanBeAdjustedUsingThe0Function: MessageKey = new MessageKey("PlannerHelpMessage", "TheTimeLineViewCanBeAdjustedUsingThe0Function");
  export const Zooming: MessageKey = new MessageKey("PlannerHelpMessage", "Zooming");
  export const _0In: MessageKey = new MessageKey("PlannerHelpMessage", "_0In");
  export const _0Out: MessageKey = new MessageKey("PlannerHelpMessage", "_0Out");
  export const TimeLineZoomingIn0: MessageKey = new MessageKey("PlannerHelpMessage", "TimeLineZoomingIn0");
  export const TimeLineZoomingOut0: MessageKey = new MessageKey("PlannerHelpMessage", "TimeLineZoomingOut0");
  export const TimeLineMoveHorizontally: MessageKey = new MessageKey("PlannerHelpMessage", "TimeLineMoveHorizontally");
  export const MilestonesAndEventsCanAlsoBeVisualizedOnTheTimeline: MessageKey = new MessageKey("PlannerHelpMessage", "MilestonesAndEventsCanAlsoBeVisualizedOnTheTimeline");
  export const EventsAreDisplayedBelowTheTimelineAndHighlightedByALineMarkingInTheCorrespondingTimePeriod: MessageKey = new MessageKey("PlannerHelpMessage", "EventsAreDisplayedBelowTheTimelineAndHighlightedByALineMarkingInTheCorrespondingTimePeriod");
  export const MileStoneFlag: MessageKey = new MessageKey("PlannerHelpMessage", "MileStoneFlag");
  export const TimeLineEnlarge0Reduce1: MessageKey = new MessageKey("PlannerHelpMessage", "TimeLineEnlarge0Reduce1");
}

export const PlannerView: EnumType<PlannerView> = new EnumType<PlannerView>("PlannerView");
export type PlannerView =
  "Manual" |
  "Effort" |
  "Baseline";

export const ProjectPlanEntity: Type<ProjectPlanEntity> = new Type<ProjectPlanEntity>("ProjectPlan");
export interface ProjectPlanEntity extends Entities.Entity {
  Type: "ProjectPlan";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  workingDaysPerWeek: number;
  weeksPerSprint: number;
  planTolerance: number;
  riskDrivenEffortWeight: number;
  baselineColor: string | null;
  events: Entities.MList<Entities.Lite<EventEntity>>;
}

export const ProjectPlanMixin: Type<ProjectPlanMixin> = new Type<ProjectPlanMixin>("ProjectPlanMixin");
export interface ProjectPlanMixin extends Entities.MixinEntity {
  Type: "ProjectPlanMixin";
  defaultPlan: Entities.Lite<ProjectPlanEntity> | null;
}

export const ProjectPlannerModel: Type<ProjectPlannerModel> = new Type<ProjectPlannerModel>("ProjectPlannerModel");
export interface ProjectPlannerModel extends Entities.ModelEntity {
  Type: "ProjectPlannerModel";
  selectedView: PlannerView;
  compareWith: Entities.Lite<PlanBaselineEntity> | null;
  earliestPossibleEnd: boolean;
}

export namespace ProjectPlanOperation {
  export const Create : Operations.ConstructSymbol_Simple<ProjectPlanEntity> = registerSymbol("Operation", "ProjectPlanOperation.Create");
  export const Save : Operations.ExecuteSymbol<ProjectPlanEntity> = registerSymbol("Operation", "ProjectPlanOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectPlanEntity> = registerSymbol("Operation", "ProjectPlanOperation.Delete");
}

export const ProjectWorkPackageEntity: Type<ProjectWorkPackageEntity> = new Type<ProjectWorkPackageEntity>("ProjectWorkPackage");
export interface ProjectWorkPackageEntity extends Entities.Entity {
  Type: "ProjectWorkPackage";
  projectPlan: Entities.Lite<ProjectPlanEntity>;
  parent: Entities.Lite<ProjectWorkPackageEntity> | null;
  routeId: string | null;
  title: string;
  description: string | null;
  purpose: string | null;
  requirements: Entities.MList<PSC.RequirementEntity>;
  minimumEffort: number | null;
  riskDrivenEffort: number | null;
  plannedEffort: number | null;
  assignedTo: Entities.Lite<Base.PlanningRoleEntity> | null;
  deliverables: Entities.MList<PSC.DeliverableEntity>;
  type: WorkPackageType | null;
  sprintNumber: number | null;
  weekNumber: number | null;
  prerequisites: Entities.MList<Entities.Lite<ProjectWorkPackageEntity>>;
  risks: Entities.MList<Entities.Lite<Risk.RiskEntity>>;
  startDate: string /*DateTime*/ | null;
  waitingDuration: number;
  endDate: string /*DateTime*/ | null;
  effectiveDuration: number;
  progress: number;
  status: WorkPackageStatus;
  attachments: Entities.MList<Files.FilePathEmbedded>;
  generatedFile: Files.FilePathEmbedded | null;
  issueKey: string | null;
  color: string | null;
  milestone: Entities.Lite<Protocol.MilestoneEntity> | null;
}

export namespace ProjectWorkPackageOperation {
  export const CreateMilestones : Operations.ConstructSymbol_FromMany<ProjectWorkPackageEntity, Protocol.MilestoneEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.CreateMilestones");
  export const Save : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.Save");
  export const CreateSibling : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.CreateSibling");
  export const Move : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.Move");
  export const Generate : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.Generate");
  export const UpdateDependentWorkPackages : Operations.ExecuteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.UpdateDependentWorkPackages");
  export const UpdateManualByEffort : Operations.ExecuteSymbol<ProjectPlanEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.UpdateManualByEffort");
  export const SyncWorkPackages : Operations.ExecuteSymbol<Project.ProjectEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.SyncWorkPackages");
  export const Delete : Operations.DeleteSymbol<ProjectWorkPackageEntity> = registerSymbol("Operation", "ProjectWorkPackageOperation.Delete");
}

export const ProjectWorkPackageTemplateEntity: Type<ProjectWorkPackageTemplateEntity> = new Type<ProjectWorkPackageTemplateEntity>("ProjectWorkPackageTemplate");
export interface ProjectWorkPackageTemplateEntity extends Entities.Entity {
  Type: "ProjectWorkPackageTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ProjectWorkPackageTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectWorkPackageTemplateEntity> = registerSymbol("Operation", "ProjectWorkPackageTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectWorkPackageTemplateEntity> = registerSymbol("Operation", "ProjectWorkPackageTemplateOperation.Delete");
}

export const SavePlanModel: Type<SavePlanModel> = new Type<SavePlanModel>("SavePlanModel");
export interface SavePlanModel extends Entities.ModelEntity {
  Type: "SavePlanModel";
  workPackage: Entities.Lite<ProjectWorkPackageEntity>;
  startDate: string /*DateTime*/;
  endDate: string /*DateTime*/;
}

export const SyncSource: EnumType<SyncSource> = new EnumType<SyncSource>("SyncSource");
export type SyncSource =
  "Agile360" |
  "JIRA" |
  "TFS";

export namespace WorkPackageFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "WorkPackageFileType.ReportFile");
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "WorkPackageFileType.Attachment");
}

export const WorkPackageImportModel: Type<WorkPackageImportModel> = new Type<WorkPackageImportModel>("WorkPackageImportModel");
export interface WorkPackageImportModel extends Entities.ModelEntity {
  Type: "WorkPackageImportModel";
  projectPlan: Entities.Lite<ProjectPlanEntity>;
  file: Files.FileEmbedded;
}

export const WorkPackageImportResultModel: Type<WorkPackageImportResultModel> = new Type<WorkPackageImportResultModel>("WorkPackageImportResultModel");
export interface WorkPackageImportResultModel extends Entities.ModelEntity {
  Type: "WorkPackageImportResultModel";
  importedCount: number;
  alreadyExistsCount: number;
  errorCount: number;
  errors: Array<string>;
}

export namespace WorkPackageMessage {
  export const WorkPackages: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackages");
  export const Sprint0From1To2: MessageKey = new MessageKey("WorkPackageMessage", "Sprint0From1To2");
  export const WorkPackageDiagramm: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageDiagramm");
  export const CycleDetectedInPredecessors: MessageKey = new MessageKey("WorkPackageMessage", "CycleDetectedInPredecessors");
  export const Expand: MessageKey = new MessageKey("WorkPackageMessage", "Expand");
  export const Collapse: MessageKey = new MessageKey("WorkPackageMessage", "Collapse");
  export const SecondRenderMode: MessageKey = new MessageKey("WorkPackageMessage", "SecondRenderMode");
  export const For0RoleIsNotAssigned: MessageKey = new MessageKey("WorkPackageMessage", "For0RoleIsNotAssigned");
  export const For0InWeek1ThereIsNotEnoughResourceToAllocate: MessageKey = new MessageKey("WorkPackageMessage", "For0InWeek1ThereIsNotEnoughResourceToAllocate");
  export const For0PlannedEffortIsNotSet: MessageKey = new MessageKey("WorkPackageMessage", "For0PlannedEffortIsNotSet");
  export const SavePlanning: MessageKey = new MessageKey("WorkPackageMessage", "SavePlanning");
  export const Summary: MessageKey = new MessageKey("WorkPackageMessage", "Summary");
  export const ToGetSummaryStartDateEndDateAndPlannedEffortOfAllNodesShouldBeSet: MessageKey = new MessageKey("WorkPackageMessage", "ToGetSummaryStartDateEndDateAndPlannedEffortOfAllNodesShouldBeSet");
  export const Duration: MessageKey = new MessageKey("WorkPackageMessage", "Duration");
  export const RequiredCapacity: MessageKey = new MessageKey("WorkPackageMessage", "RequiredCapacity");
  export const AssignedCapacityPD: MessageKey = new MessageKey("WorkPackageMessage", "AssignedCapacityPD");
  export const AllocatedCapacityPD: MessageKey = new MessageKey("WorkPackageMessage", "AllocatedCapacityPD");
  export const NumberOfIterations: MessageKey = new MessageKey("WorkPackageMessage", "NumberOfIterations");
  export const NumberOfWorkPackages: MessageKey = new MessageKey("WorkPackageMessage", "NumberOfWorkPackages");
  export const RoleName: MessageKey = new MessageKey("WorkPackageMessage", "RoleName");
  export const NotAssignedToAnyRole: MessageKey = new MessageKey("WorkPackageMessage", "NotAssignedToAnyRole");
  export const EndDateWithBuffer0: MessageKey = new MessageKey("WorkPackageMessage", "EndDateWithBuffer0");
  export const Percent: MessageKey = new MessageKey("WorkPackageMessage", "Percent");
  export const NumberOfServices: MessageKey = new MessageKey("WorkPackageMessage", "NumberOfServices");
  export const ProjectSummary: MessageKey = new MessageKey("WorkPackageMessage", "ProjectSummary");
  export const WorkPackageTemplateNotFound: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageTemplateNotFound");
  export const Generate: MessageKey = new MessageKey("WorkPackageMessage", "Generate");
  export const Project0WasNotFoundInJiraProjects: MessageKey = new MessageKey("WorkPackageMessage", "Project0WasNotFoundInJiraProjects");
  export const PushToJira: MessageKey = new MessageKey("WorkPackageMessage", "PushToJira");
  export const In0HeirarchyLevelCanNotBeMoreThan1Levels2: MessageKey = new MessageKey("WorkPackageMessage", "In0HeirarchyLevelCanNotBeMoreThan1Levels2");
  export const TypeCanNotSetToEpic0: MessageKey = new MessageKey("WorkPackageMessage", "TypeCanNotSetToEpic0");
  export const TypeMustSetToEpic0: MessageKey = new MessageKey("WorkPackageMessage", "TypeMustSetToEpic0");
  export const TypeMustSetToTask0: MessageKey = new MessageKey("WorkPackageMessage", "TypeMustSetToTask0");
  export const TheseWorkPackagesAreUpdatedBothInAgile360And0PleaseSelectTheSyncSource: MessageKey = new MessageKey("WorkPackageMessage", "TheseWorkPackagesAreUpdatedBothInAgile360And0PleaseSelectTheSyncSource");
  export const WorkPackagesAreChangedAfterSyncStart: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackagesAreChangedAfterSyncStart");
  export const JiraIssuesAreChangedAfterSyncStart: MessageKey = new MessageKey("WorkPackageMessage", "JiraIssuesAreChangedAfterSyncStart");
  export const SelectSyncSource: MessageKey = new MessageKey("WorkPackageMessage", "SelectSyncSource");
  export const AllConfigurationAreEmptyAtLeastOneOfThemShouldBeSet: MessageKey = new MessageKey("WorkPackageMessage", "AllConfigurationAreEmptyAtLeastOneOfThemShouldBeSet");
  export const JiraSettingInSyncConfigIsEmpty: MessageKey = new MessageKey("WorkPackageMessage", "JiraSettingInSyncConfigIsEmpty");
  export const TFSSettingInSyncConfigurationIsEmpty: MessageKey = new MessageKey("WorkPackageMessage", "TFSSettingInSyncConfigurationIsEmpty");
  export const JiraProjectSettingsErrorCustomField0InIssueType1NotFound: MessageKey = new MessageKey("WorkPackageMessage", "JiraProjectSettingsErrorCustomField0InIssueType1NotFound");
  export const ThereIsNotAnyMappingFor0: MessageKey = new MessageKey("WorkPackageMessage", "ThereIsNotAnyMappingFor0");
  export const WorkPackageTypeIsNotDefined0: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageTypeIsNotDefined0");
  export const ChildWorkPackageTypeIsNotValidAccordingToTheParentType: MessageKey = new MessageKey("WorkPackageMessage", "ChildWorkPackageTypeIsNotValidAccordingToTheParentType");
  export const TFSWorkItemsAreChangedAfterSyncStart: MessageKey = new MessageKey("WorkPackageMessage", "TFSWorkItemsAreChangedAfterSyncStart");
  export const TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound: MessageKey = new MessageKey("WorkPackageMessage", "TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound");
  export const WorkPackageTypes0AreNotMappedIn1Settings2: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageTypes0AreNotMappedIn1Settings2");
  export const Name: MessageKey = new MessageKey("WorkPackageMessage", "Name");
  export const Info: MessageKey = new MessageKey("WorkPackageMessage", "Info");
  export const Days: MessageKey = new MessageKey("WorkPackageMessage", "Days");
  export const WorkPackageWPNameWithHierarchyProjectPhaseWorkPackageWPMilestoneMSUserStoryUSTask: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageWPNameWithHierarchyProjectPhaseWorkPackageWPMilestoneMSUserStoryUSTask");
  export const WorkPackageBasicInfoStartDateEndDateWorkDurationPrerequisitesProgress: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageBasicInfoStartDateEndDateWorkDurationPrerequisitesProgress");
  export const WorkPackageEffortInfoAssignedToMinimumEffortRiskDrivenEffortAndPlannedEffort: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageEffortInfoAssignedToMinimumEffortRiskDrivenEffortAndPlannedEffort");
  export const DateIsInvalid: MessageKey = new MessageKey("WorkPackageMessage", "DateIsInvalid");
  export const Planner: MessageKey = new MessageKey("WorkPackageMessage", "Planner");
  export const OpenDetailView: MessageKey = new MessageKey("WorkPackageMessage", "OpenDetailView");
  export const ErrorStartDateIsNotSetCalculatedValueIs0: MessageKey = new MessageKey("WorkPackageMessage", "ErrorStartDateIsNotSetCalculatedValueIs0");
  export const ErrorEndDateIsNotSetCalculatedValueIs0: MessageKey = new MessageKey("WorkPackageMessage", "ErrorEndDateIsNotSetCalculatedValueIs0");
  export const WarningStartDateIsSmallerThan0: MessageKey = new MessageKey("WorkPackageMessage", "WarningStartDateIsSmallerThan0");
  export const WarningStartDateIsBiggerThan0: MessageKey = new MessageKey("WorkPackageMessage", "WarningStartDateIsBiggerThan0");
  export const WarningEndDateIsBiggerThan0: MessageKey = new MessageKey("WorkPackageMessage", "WarningEndDateIsBiggerThan0");
  export const ErrorEndDateCanNotBeSmallerThan0: MessageKey = new MessageKey("WorkPackageMessage", "ErrorEndDateCanNotBeSmallerThan0");
  export const ErrorStartDateIsSmallerThanPlanStartDate0: MessageKey = new MessageKey("WorkPackageMessage", "ErrorStartDateIsSmallerThanPlanStartDate0");
  export const ErrorEndDateIsBiggerThanPlanEndDate0: MessageKey = new MessageKey("WorkPackageMessage", "ErrorEndDateIsBiggerThanPlanEndDate0");
  export const PleaseConfirmYouWantToDeleteWorkPackage0WithAllChildren: MessageKey = new MessageKey("WorkPackageMessage", "PleaseConfirmYouWantToDeleteWorkPackage0WithAllChildren");
  export const TheWorkPackage0IsUsedAsPrerequisitePleaseConfirmYouWantToDeleteItWithAllItsChildrenAndRemoveFromPrerequisitesList: MessageKey = new MessageKey("WorkPackageMessage", "TheWorkPackage0IsUsedAsPrerequisitePleaseConfirmYouWantToDeleteItWithAllItsChildrenAndRemoveFromPrerequisitesList");
  export const DoYouWantDependentWorkPackagesToBeMovedByTheSameAmount: MessageKey = new MessageKey("WorkPackageMessage", "DoYouWantDependentWorkPackagesToBeMovedByTheSameAmount");
  export const UpdateManualByEffort: MessageKey = new MessageKey("WorkPackageMessage", "UpdateManualByEffort");
  export const AreYouSureYouWantToOverrideManualDatesByCalculatedDatesInEffortView: MessageKey = new MessageKey("WorkPackageMessage", "AreYouSureYouWantToOverrideManualDatesByCalculatedDatesInEffortView");
  export const WorkPackageSyncConfigurationNotFound: MessageKey = new MessageKey("WorkPackageMessage", "WorkPackageSyncConfigurationNotFound");
  export const NewBaseline: MessageKey = new MessageKey("WorkPackageMessage", "NewBaseline");
  export const Row01IsNotSet: MessageKey = new MessageKey("WorkPackageMessage", "Row01IsNotSet");
  export const Row0ParentWorkPackageOfId1NotFound: MessageKey = new MessageKey("WorkPackageMessage", "Row0ParentWorkPackageOfId1NotFound");
  export const Row0PreviousNodeOf1NotFound: MessageKey = new MessageKey("WorkPackageMessage", "Row0PreviousNodeOf1NotFound");
  export const Row0PrerequisiteNodeWithId1NotFound: MessageKey = new MessageKey("WorkPackageMessage", "Row0PrerequisiteNodeWithId1NotFound");
  export const UpdateCalculation: MessageKey = new MessageKey("WorkPackageMessage", "UpdateCalculation");
  export const TheseNodesWillBeAffected0DoYouWantToUpdateTheirDatesAutomatically: MessageKey = new MessageKey("WorkPackageMessage", "TheseNodesWillBeAffected0DoYouWantToUpdateTheirDatesAutomatically");
  export const PlanOverview: MessageKey = new MessageKey("WorkPackageMessage", "PlanOverview");
  export const Options: MessageKey = new MessageKey("WorkPackageMessage", "Options");
  export const TotalItems: MessageKey = new MessageKey("WorkPackageMessage", "TotalItems");
  export const TotalItemsNeedingAttention: MessageKey = new MessageKey("WorkPackageMessage", "TotalItemsNeedingAttention");
  export const ItemsOnTrack: MessageKey = new MessageKey("WorkPackageMessage", "ItemsOnTrack");
  export const ProgressFromPlanner: MessageKey = new MessageKey("WorkPackageMessage", "ProgressFromPlanner");
}

export const WorkPackageStatus: EnumType<WorkPackageStatus> = new EnumType<WorkPackageStatus>("WorkPackageStatus");
export type WorkPackageStatus =
  "Open" |
  "InProgress" |
  "Done";

export const WorkPackageSyncEntity: Type<WorkPackageSyncEntity> = new Type<WorkPackageSyncEntity>("WorkPackageSync");
export interface WorkPackageSyncEntity extends Entities.Entity {
  Type: "WorkPackageSync";
  project: Entities.Lite<Project.ProjectEntity>;
  syncTime: string /*DateTime*/;
}

export const WorkPackageSyncModel: Type<WorkPackageSyncModel> = new Type<WorkPackageSyncModel>("WorkPackageSyncModel");
export interface WorkPackageSyncModel extends Entities.ModelEntity {
  Type: "WorkPackageSyncModel";
  startTime: string /*DateTime*/;
  lastSyncTime: string /*DateTime*/;
  syncType: Tasks.ProjectSynchronizationType;
  conflicts: Entities.MList<WPSyncConflictEmbedded>;
}

export namespace WorkPackageSyncOperation {
  export const Save : Operations.ExecuteSymbol<WorkPackageSyncEntity> = registerSymbol("Operation", "WorkPackageSyncOperation.Save");
  export const Delete : Operations.DeleteSymbol<WorkPackageSyncEntity> = registerSymbol("Operation", "WorkPackageSyncOperation.Delete");
}

export const WorkPackageType: EnumType<WorkPackageType> = new EnumType<WorkPackageType>("WorkPackageType");
export type WorkPackageType =
  "Epic" |
  "Feature" |
  "UserStory" |
  "Task";

export const WPCustomFieldConfigurationEmbedded: Type<WPCustomFieldConfigurationEmbedded> = new Type<WPCustomFieldConfigurationEmbedded>("WPCustomFieldConfigurationEmbedded");
export interface WPCustomFieldConfigurationEmbedded extends Entities.EmbeddedEntity {
  Type: "WPCustomFieldConfigurationEmbedded";
  workPackageIDField: string;
  isWorkPackageField: string;
  purposeField: string;
  progressField: string;
  startDateField: string;
  endDateField: string;
  wPTypes: Entities.MList<WPTypeMapEmbedded>;
}

export const WPMoveModel: Type<WPMoveModel> = new Type<WPMoveModel>("WPMoveModel");
export interface WPMoveModel extends Entities.ModelEntity {
  Type: "WPMoveModel";
  moveTo: PSC.PSCMoveTo;
  sibling: Entities.Lite<ProjectWorkPackageEntity>;
}

export const WPSyncConfigurationEntity: Type<WPSyncConfigurationEntity> = new Type<WPSyncConfigurationEntity>("WPSyncConfiguration");
export interface WPSyncConfigurationEntity extends Entities.Entity {
  Type: "WPSyncConfiguration";
  project: Entities.Lite<Project.ProjectEntity>;
  projectPlan: Entities.Lite<ProjectPlanEntity>;
  jIRA: WPCustomFieldConfigurationEmbedded | null;
  tFS: WPCustomFieldConfigurationEmbedded | null;
  gitLab: WPCustomFieldConfigurationEmbedded | null;
}

export namespace WPSyncConfigurationOperation {
  export const Save : Operations.ExecuteSymbol<WPSyncConfigurationEntity> = registerSymbol("Operation", "WPSyncConfigurationOperation.Save");
  export const Delete : Operations.DeleteSymbol<WPSyncConfigurationEntity> = registerSymbol("Operation", "WPSyncConfigurationOperation.Delete");
}

export const WPSyncConflictEmbedded: Type<WPSyncConflictEmbedded> = new Type<WPSyncConflictEmbedded>("WPSyncConflictEmbedded");
export interface WPSyncConflictEmbedded extends Entities.EmbeddedEntity {
  Type: "WPSyncConflictEmbedded";
  workPackage: Entities.Lite<ProjectWorkPackageEntity>;
  wPUpdatedOn: string /*DateTime*/;
  issueKey: string;
  issueUpdatedOn: string /*DateTime*/;
  source: SyncSource;
}

export const WPTypeMapEmbedded: Type<WPTypeMapEmbedded> = new Type<WPTypeMapEmbedded>("WPTypeMapEmbedded");
export interface WPTypeMapEmbedded extends Entities.EmbeddedEntity {
  Type: "WPTypeMapEmbedded";
  workPackageType: WorkPackageType;
  isNotMapped: boolean;
  mappedTo: string | null;
}

