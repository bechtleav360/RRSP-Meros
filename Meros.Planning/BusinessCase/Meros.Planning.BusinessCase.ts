//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as PSC from '../PSC/Meros.Planning.PSC'
import * as Base from '../Base/Meros.Planning.Base'
import * as Protocol from '../../Meros.Protocol/Meros.Protocol'
import * as Risk from '../../Meros.Risk/Meros.Risk'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Word from '../../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Roadmap from '../../Meros.Roadmap/Meros.Roadmap'


export const BusinessCaseBaselineEmbedded: Type<BusinessCaseBaselineEmbedded> = new Type<BusinessCaseBaselineEmbedded>("BusinessCaseBaselineEmbedded");
export interface BusinessCaseBaselineEmbedded extends Entities.EmbeddedEntity {
  Type: "BusinessCaseBaselineEmbedded";
  baseLine: Files.FilePathEmbedded;
  version: number;
  title: string | null;
}

export const BusinessCaseEntity: Type<BusinessCaseEntity> = new Type<BusinessCaseEntity>("BusinessCase");
export interface BusinessCaseEntity extends Entities.Entity {
  Type: "BusinessCase";
  project: Entities.Lite<Project.ProjectEntity>;
  clientSummary: string | null;
  reasons: string | null;
  reasonGoals: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  options: string | null;
  expectedBenefits: string | null;
  expectedBenefitsGoals: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  timeFrame: string | null;
  milestons: Entities.MList<Entities.Lite<Protocol.MilestoneEntity>>;
  expectedNegativeSideEffect: string | null;
  investmentCalculation: string | null;
  mainRisks: string | null;
  risks: Entities.MList<Entities.Lite<Risk.ProjectRiskEntity>>;
  baselines: Entities.MList<BusinessCaseBaselineEmbedded>;
}

export module BusinessCaseFileType {
  export const BaseLine : Files.FileTypeSymbol = registerSymbol("FileType", "BusinessCaseFileType.BaseLine");
}

export module BusinessCaseMessage {
  export const ProjectOverview: MessageKey = new MessageKey("BusinessCaseMessage", "ProjectOverview");
  export const ProjectName: MessageKey = new MessageKey("BusinessCaseMessage", "ProjectName");
  export const ReasonsForTheProject: MessageKey = new MessageKey("BusinessCaseMessage", "ReasonsForTheProject");
  export const BenefitsAndResults: MessageKey = new MessageKey("BusinessCaseMessage", "BenefitsAndResults");
  export const Costs: MessageKey = new MessageKey("BusinessCaseMessage", "Costs");
  export const OptionsAndInvestment: MessageKey = new MessageKey("BusinessCaseMessage", "OptionsAndInvestment");
  export const ExpectedTotalCosts: MessageKey = new MessageKey("BusinessCaseMessage", "ExpectedTotalCosts");
  export const RiskAssessment: MessageKey = new MessageKey("BusinessCaseMessage", "RiskAssessment");
  export const ScheduleAndMilestones: MessageKey = new MessageKey("BusinessCaseMessage", "ScheduleAndMilestones");
  export const Schedules: MessageKey = new MessageKey("BusinessCaseMessage", "Schedules");
  export const StakeholdersAndGovernance: MessageKey = new MessageKey("BusinessCaseMessage", "StakeholdersAndGovernance");
  export const ProjectTimeFrame: MessageKey = new MessageKey("BusinessCaseMessage", "ProjectTimeFrame");
  export const CommitteesAndSteeringCommittee: MessageKey = new MessageKey("BusinessCaseMessage", "CommitteesAndSteeringCommittee");
  export const OptionsAndAlternatives: MessageKey = new MessageKey("BusinessCaseMessage", "OptionsAndAlternatives");
  export const InvestmentAssessment: MessageKey = new MessageKey("BusinessCaseMessage", "InvestmentAssessment");
  export const ChangeHistory: MessageKey = new MessageKey("BusinessCaseMessage", "ChangeHistory");
  export const ShowAdvancedFields: MessageKey = new MessageKey("BusinessCaseMessage", "ShowAdvancedFields");
  export const HideAdvancedFields: MessageKey = new MessageKey("BusinessCaseMessage", "HideAdvancedFields");
  export const Select0: MessageKey = new MessageKey("BusinessCaseMessage", "Select0");
  export const Summary: MessageKey = new MessageKey("BusinessCaseMessage", "Summary");
  export const BusinessCaseTemplateNotFound: MessageKey = new MessageKey("BusinessCaseMessage", "BusinessCaseTemplateNotFound");
  export const BaselineTitle: MessageKey = new MessageKey("BusinessCaseMessage", "BaselineTitle");
  export const PleaseTypeInTheTitleOfBaseline: MessageKey = new MessageKey("BusinessCaseMessage", "PleaseTypeInTheTitleOfBaseline");
  export const NoBaselineCreated: MessageKey = new MessageKey("BusinessCaseMessage", "NoBaselineCreated");
}

export module BusinessCaseOperation {
  export const Save : Operations.ExecuteSymbol<BusinessCaseEntity> = registerSymbol("Operation", "BusinessCaseOperation.Save");
  export const CreateBaseline : Operations.ExecuteSymbol<BusinessCaseEntity> = registerSymbol("Operation", "BusinessCaseOperation.CreateBaseline");
}

export const ProjectBusinessCaseTemplateEntity: Type<ProjectBusinessCaseTemplateEntity> = new Type<ProjectBusinessCaseTemplateEntity>("ProjectBusinessCaseTemplate");
export interface ProjectBusinessCaseTemplateEntity extends Entities.Entity {
  Type: "ProjectBusinessCaseTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export module ProjectBusinessCaseTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectBusinessCaseTemplateEntity> = registerSymbol("Operation", "ProjectBusinessCaseTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectBusinessCaseTemplateEntity> = registerSymbol("Operation", "ProjectBusinessCaseTemplateOperation.Delete");
}

export const ProjectCharterEntity: Type<ProjectCharterEntity> = new Type<ProjectCharterEntity>("ProjectCharter");
export interface ProjectCharterEntity extends Entities.Entity {
  Type: "ProjectCharter";
  project: Entities.Lite<Project.ProjectEntity>;
  projectSummary: string | null;
  scopeSummary: string | null;
  inScopeRequirements: Entities.MList<Entities.Lite<PSC.ProjectRequirementEntity>>;
  outOfScopeRequirements: Entities.MList<Entities.Lite<PSC.ProjectRequirementEntity>>;
  successCriteria: string | null;
  successCriteriaGoals: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  stakeholders: string | null;
  stakeholderGoals: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  deliverables: Entities.MList<Entities.Lite<PSC.ProjectDeliverableEntity>>;
  requirement: string | null;
  requirements: Entities.MList<Entities.Lite<PSC.ProjectRequirementEntity>>;
  constraint: string | null;
  constraints: Entities.MList<Entities.Lite<PSC.ProjectConstraintEntity>>;
  assumption: string | null;
  assumptions: Entities.MList<Entities.Lite<PSC.ProjectAssumptionEntity>>;
  risk: string | null;
  risks: Entities.MList<Entities.Lite<Risk.ProjectRiskEntity>>;
  milestons: Entities.MList<Entities.Lite<Protocol.MilestoneEntity>>;
  resources: string | null;
  roles: Entities.MList<Entities.Lite<Base.PlanningRoleEntity>>;
  reviewDates: Entities.MList<Entities.Lite<Roadmap.EventEntity>>;
  method: ProjectCharterTextBlockEntity | null;
  summary: ProjectCharterTextBlockEntity | null;
  changeManagement: ProjectCharterTextBlockEntity | null;
  configurationManagement: ProjectCharterTextBlockEntity | null;
  businessImplementation: ProjectCharterTextBlockEntity | null;
  roleDescription: ProjectCharterTextBlockEntity | null;
  baselines: Entities.MList<BusinessCaseBaselineEmbedded>;
}

export module ProjectCharterMessage {
  export const ProjectOverview: MessageKey = new MessageKey("ProjectCharterMessage", "ProjectOverview");
  export const ProjectName: MessageKey = new MessageKey("ProjectCharterMessage", "ProjectName");
  export const ProjectScope: MessageKey = new MessageKey("ProjectCharterMessage", "ProjectScope");
  export const ReasonsForTheProject: MessageKey = new MessageKey("ProjectCharterMessage", "ReasonsForTheProject");
  export const BenefitsAndResults: MessageKey = new MessageKey("ProjectCharterMessage", "BenefitsAndResults");
  export const Costs: MessageKey = new MessageKey("ProjectCharterMessage", "Costs");
  export const CostsTimeAndResources: MessageKey = new MessageKey("ProjectCharterMessage", "CostsTimeAndResources");
  export const Resources: MessageKey = new MessageKey("ProjectCharterMessage", "Resources");
  export const ExpectedTotalCosts: MessageKey = new MessageKey("ProjectCharterMessage", "ExpectedTotalCosts");
  export const RiskAssessment: MessageKey = new MessageKey("ProjectCharterMessage", "RiskAssessment");
  export const ScheduleAndMilestones: MessageKey = new MessageKey("ProjectCharterMessage", "ScheduleAndMilestones");
  export const Schedules: MessageKey = new MessageKey("ProjectCharterMessage", "Schedules");
  export const StakeholdersAndGovernance: MessageKey = new MessageKey("ProjectCharterMessage", "StakeholdersAndGovernance");
  export const ProjectTimeFrame: MessageKey = new MessageKey("ProjectCharterMessage", "ProjectTimeFrame");
  export const CommitteesAndSteeringCommittee: MessageKey = new MessageKey("ProjectCharterMessage", "CommitteesAndSteeringCommittee");
  export const OptionsAndAlternatives: MessageKey = new MessageKey("ProjectCharterMessage", "OptionsAndAlternatives");
  export const InvestmentAssessment: MessageKey = new MessageKey("ProjectCharterMessage", "InvestmentAssessment");
  export const ChangeHistory: MessageKey = new MessageKey("ProjectCharterMessage", "ChangeHistory");
  export const ShowAdvancedFields: MessageKey = new MessageKey("ProjectCharterMessage", "ShowAdvancedFields");
  export const HideAdvancedFields: MessageKey = new MessageKey("ProjectCharterMessage", "HideAdvancedFields");
  export const Select0: MessageKey = new MessageKey("ProjectCharterMessage", "Select0");
  export const Summary: MessageKey = new MessageKey("ProjectCharterMessage", "Summary");
  export const ProjectCharterTemplateNotFound: MessageKey = new MessageKey("ProjectCharterMessage", "ProjectCharterTemplateNotFound");
  export const BaselineTitle: MessageKey = new MessageKey("ProjectCharterMessage", "BaselineTitle");
  export const PleaseTypeInTheTitleOfBaseline: MessageKey = new MessageKey("ProjectCharterMessage", "PleaseTypeInTheTitleOfBaseline");
  export const NoBaselineCreated: MessageKey = new MessageKey("ProjectCharterMessage", "NoBaselineCreated");
  export const ThisTextTemplateIsUsed: MessageKey = new MessageKey("ProjectCharterMessage", "ThisTextTemplateIsUsed");
}

export module ProjectCharterOperation {
  export const Save : Operations.ExecuteSymbol<ProjectCharterEntity> = registerSymbol("Operation", "ProjectCharterOperation.Save");
  export const CreateBaseline : Operations.ExecuteSymbol<ProjectCharterEntity> = registerSymbol("Operation", "ProjectCharterOperation.CreateBaseline");
}

export const ProjectCharterTextBlockEntity: Type<ProjectCharterTextBlockEntity> = new Type<ProjectCharterTextBlockEntity>("ProjectCharterTextBlock");
export interface ProjectCharterTextBlockEntity extends Entities.Entity {
  Type: "ProjectCharterTextBlock";
  name: string;
  owner: Entities.Lite<ProjectCharterEntity> | null;
  property: Basics.PropertyRouteEntity;
  text: string;
}

export module ProjectCharterTextBlockOperation {
  export const Save : Operations.ExecuteSymbol<ProjectCharterTextBlockEntity> = registerSymbol("Operation", "ProjectCharterTextBlockOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectCharterTextBlockEntity> = registerSymbol("Operation", "ProjectCharterTextBlockOperation.Delete");
}

export const ProjectProjectCharterTemplateEntity: Type<ProjectProjectCharterTemplateEntity> = new Type<ProjectProjectCharterTemplateEntity>("ProjectProjectCharterTemplate");
export interface ProjectProjectCharterTemplateEntity extends Entities.Entity {
  Type: "ProjectProjectCharterTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export module ProjectProjectCharterTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectProjectCharterTemplateEntity> = registerSymbol("Operation", "ProjectProjectCharterTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectProjectCharterTemplateEntity> = registerSymbol("Operation", "ProjectProjectCharterTemplateOperation.Delete");
}

