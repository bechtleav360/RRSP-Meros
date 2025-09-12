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
import * as WorkPackage from '../WorkPackage/Meros.Planning.WorkPackage'
import * as Protocol from '../../Meros.Protocol/Meros.Protocol'
import * as Risk from '../../Meros.Risk/Meros.Risk'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Word from '../../../Framework/Extensions/Signum.Word/Signum.Word'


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
  domain: Entities.Lite<Project.ProjectEntity>;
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
  risks: Entities.MList<Entities.Lite<Risk.RiskEntity>>;
  baselines: Entities.MList<BusinessCaseBaselineEmbedded>;
}

export namespace BusinessCaseFileType {
  export const BaseLine : Files.FileTypeSymbol = registerSymbol("FileType", "BusinessCaseFileType.BaseLine");
}

export namespace BusinessCaseMessage {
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

export namespace BusinessCaseOperation {
  export const Save : Operations.ExecuteSymbol<BusinessCaseEntity> = registerSymbol("Operation", "BusinessCaseOperation.Save");
  export const CreateBaseline : Operations.ExecuteSymbol<BusinessCaseEntity> = registerSymbol("Operation", "BusinessCaseOperation.CreateBaseline");
}

export const CharterEntity: Type<CharterEntity> = new Type<CharterEntity>("Charter");
export interface CharterEntity extends Entities.Entity {
  Type: "Charter";
  domain: Entities.Lite<Project.ProjectEntity>;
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
  risks: Entities.MList<Entities.Lite<Risk.RiskEntity>>;
  milestons: Entities.MList<Entities.Lite<Protocol.MilestoneEntity>>;
  resources: string | null;
  roles: Entities.MList<Entities.Lite<Base.PlanningRoleEntity>>;
  reviewDates: Entities.MList<Entities.Lite<WorkPackage.EventEntity>>;
  method: CharterTextBlockEntity | null;
  summary: CharterTextBlockEntity | null;
  changeManagement: CharterTextBlockEntity | null;
  configurationManagement: CharterTextBlockEntity | null;
  roleDescription: CharterTextBlockEntity | null;
  businessImplementation: string | null;
  baselines: Entities.MList<BusinessCaseBaselineEmbedded>;
}

export namespace CharterOperation {
  export const Save : Operations.ExecuteSymbol<CharterEntity> = registerSymbol("Operation", "CharterOperation.Save");
  export const CreateBaseline : Operations.ExecuteSymbol<CharterEntity> = registerSymbol("Operation", "CharterOperation.CreateBaseline");
}

export const CharterTextBlockEntity: Type<CharterTextBlockEntity> = new Type<CharterTextBlockEntity>("CharterTextBlock");
export interface CharterTextBlockEntity extends Entities.Entity {
  Type: "CharterTextBlock";
  name: string;
  charter: Entities.Lite<CharterEntity> | null;
  property: Basics.PropertyRouteEntity;
  text: string;
}

export const ProjectBusinessCaseTemplateEntity: Type<ProjectBusinessCaseTemplateEntity> = new Type<ProjectBusinessCaseTemplateEntity>("ProjectBusinessCaseTemplate");
export interface ProjectBusinessCaseTemplateEntity extends Entities.Entity {
  Type: "ProjectBusinessCaseTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ProjectBusinessCaseTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectBusinessCaseTemplateEntity> = registerSymbol("Operation", "ProjectBusinessCaseTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectBusinessCaseTemplateEntity> = registerSymbol("Operation", "ProjectBusinessCaseTemplateOperation.Delete");
}

export namespace ProjectCharterMessage {
  export const Overview: MessageKey = new MessageKey("ProjectCharterMessage", "Overview");
  export const Name: MessageKey = new MessageKey("ProjectCharterMessage", "Name");
  export const Scope: MessageKey = new MessageKey("ProjectCharterMessage", "Scope");
  export const Costs: MessageKey = new MessageKey("ProjectCharterMessage", "Costs");
  export const CostsTimeAndResources: MessageKey = new MessageKey("ProjectCharterMessage", "CostsTimeAndResources");
  export const Resources: MessageKey = new MessageKey("ProjectCharterMessage", "Resources");
  export const ExpectedTotalCosts: MessageKey = new MessageKey("ProjectCharterMessage", "ExpectedTotalCosts");
  export const RiskAssessment: MessageKey = new MessageKey("ProjectCharterMessage", "RiskAssessment");
  export const ScheduleAndMilestones: MessageKey = new MessageKey("ProjectCharterMessage", "ScheduleAndMilestones");
  export const TimeFrame: MessageKey = new MessageKey("ProjectCharterMessage", "TimeFrame");
  export const ChangeHistory: MessageKey = new MessageKey("ProjectCharterMessage", "ChangeHistory");
  export const Select0: MessageKey = new MessageKey("ProjectCharterMessage", "Select0");
  export const Summary: MessageKey = new MessageKey("ProjectCharterMessage", "Summary");
  export const CharterTemplateNotFound: MessageKey = new MessageKey("ProjectCharterMessage", "CharterTemplateNotFound");
  export const BaselineTitle: MessageKey = new MessageKey("ProjectCharterMessage", "BaselineTitle");
  export const PleaseTypeInTheTitleOfBaseline: MessageKey = new MessageKey("ProjectCharterMessage", "PleaseTypeInTheTitleOfBaseline");
  export const NoBaselineCreated: MessageKey = new MessageKey("ProjectCharterMessage", "NoBaselineCreated");
  export const ThisTextIsUsedInChartersIfYouChangeItWillBeChangedEveryWhere: MessageKey = new MessageKey("ProjectCharterMessage", "ThisTextIsUsedInChartersIfYouChangeItWillBeChangedEveryWhere");
  export const CloneAndEdit: MessageKey = new MessageKey("ProjectCharterMessage", "CloneAndEdit");
  export const Procedure: MessageKey = new MessageKey("ProjectCharterMessage", "Procedure");
}

export const ProjectCharterTemplateEntity: Type<ProjectCharterTemplateEntity> = new Type<ProjectCharterTemplateEntity>("ProjectCharterTemplate");
export interface ProjectCharterTemplateEntity extends Entities.Entity {
  Type: "ProjectCharterTemplate";
  source: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export namespace ProjectCharterTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectCharterTemplateEntity> = registerSymbol("Operation", "ProjectCharterTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectCharterTemplateEntity> = registerSymbol("Operation", "ProjectCharterTemplateOperation.Delete");
}

export namespace ProjectCharterTextBlockOperation {
  export const Save : Operations.ExecuteSymbol<CharterTextBlockEntity> = registerSymbol("Operation", "ProjectCharterTextBlockOperation.Save");
  export const Delete : Operations.DeleteSymbol<CharterTextBlockEntity> = registerSymbol("Operation", "ProjectCharterTextBlockOperation.Delete");
}

