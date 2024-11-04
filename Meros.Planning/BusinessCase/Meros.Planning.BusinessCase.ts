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


export const BusinessCaseBaseLineEmbedded: Type<BusinessCaseBaseLineEmbedded> = new Type<BusinessCaseBaseLineEmbedded>("BusinessCaseBaseLineEmbedded");
export interface BusinessCaseBaseLineEmbedded extends Entities.EmbeddedEntity {
  Type: "BusinessCaseBaseLineEmbedded";
  baseLine: Files.FilePathEmbedded;
  version: number;
  title: string | null;
}

export const BusinessCaseEntity: Type<BusinessCaseEntity> = new Type<BusinessCaseEntity>("BusinessCase");
export interface BusinessCaseEntity extends Entities.Entity {
  Type: "BusinessCase";
  project: Entities.Lite<Project.ProjectEntity>;
  projectDescription: string | null;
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
  export const ExpectedTotalCosts: MessageKey = new MessageKey("BusinessCaseMessage", "ExpectedTotalCosts");
  export const RiskAssessment: MessageKey = new MessageKey("BusinessCaseMessage", "RiskAssessment");
  export const ScheduleAndMilestones: MessageKey = new MessageKey("BusinessCaseMessage", "ScheduleAndMilestones");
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
}

export module BusinessCaseOperation {
  export const Save : Operations.ExecuteSymbol<BusinessCaseEntity> = registerSymbol("Operation", "BusinessCaseOperation.Save");
  export const CreateBaseLine : Operations.ExecuteSymbol<BusinessCaseEntity> = registerSymbol("Operation", "BusinessCaseOperation.CreateBaseLine");
  export const Delete : Operations.DeleteSymbol<BusinessCaseEntity> = registerSymbol("Operation", "BusinessCaseOperation.Delete");
}

