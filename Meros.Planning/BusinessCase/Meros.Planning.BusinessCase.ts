//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'
import * as PSC from '../PSC/Meros.Planning.PSC'
import * as Risk from '../../Meros.Risk/Meros.Risk'
import * as Protocol from '../../Meros.Protocol/Meros.Protocol'
import * as Stakeholder from '../../Meros.Stakeholder/Meros.Stakeholder'
import * as Roadmap from '../../Meros.Roadmap/Meros.Roadmap'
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
  project: Entities.Lite<Project.ProjectEntity>;
  projectSummary: string | null;
  projectGoals: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  businessBackground: string | null;
  strategicOrientation: string | null;
  benefitStartDate: string /*DateOnly*/ | null;
  benefitEndDate: string /*DateOnly*/ | null;
  expectedBenefits: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  nonFinancialBenefits: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  measurableCriteria: Entities.MList<Entities.Lite<PSC.ProjectGoalEntity>>;
  sourceOfFunding: string | null;
  risks: Entities.MList<Entities.Lite<Risk.ProjectRiskEntity>>;
  milestons: Entities.MList<Entities.Lite<Protocol.MilestoneEntity>>;
  projectSponsors: string | null;
  stakeholders: Entities.MList<Entities.Lite<Stakeholder.StakeholderEntity>>;
  possibleAlternatives: string | null;
  costBenefitComparison: string | null;
  reviewDates: Entities.MList<Entities.Lite<Roadmap.EventEntity>>;
  returnOnInvestment: string | null;
  breakEvenAnalyse: string | null;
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
  export const CostsOptionsAndInvestment: MessageKey = new MessageKey("BusinessCaseMessage", "CostsOptionsAndInvestment");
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

