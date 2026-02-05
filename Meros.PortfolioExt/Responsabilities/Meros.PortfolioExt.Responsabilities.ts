//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const DomainResponsibilityEntity: Type<DomainResponsibilityEntity> = new Type<DomainResponsibilityEntity>("DomainResponsibility");
export interface DomainResponsibilityEntity extends Entities.Entity {
  Type: "DomainResponsibility";
  domainLevel: Project.DomainLevel;
  level: DomainResponsibilityLevel;
  shortName: string;
  name: string;
  description: string;
  dutyDescription: string;
  iconName: string;
  onlyOneMember: boolean;
  displayAsOwner: boolean;
}

export const DomainResponsibilityGroupEntity: Type<DomainResponsibilityGroupEntity> = new Type<DomainResponsibilityGroupEntity>("DomainResponsibilityGroup");
export interface DomainResponsibilityGroupEntity extends Entities.Entity {
  Type: "DomainResponsibilityGroup";
  domain: Entities.Lite<Project.IDomainEntity>;
  name: string;
}

export namespace DomainResponsibilityGroupOperation {
  export const Save : Operations.ExecuteSymbol<DomainResponsibilityGroupEntity> = registerSymbol("Operation", "DomainResponsibilityGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainResponsibilityGroupEntity> = registerSymbol("Operation", "DomainResponsibilityGroupOperation.Delete");
}

export const DomainResponsibilityLevel: EnumType<DomainResponsibilityLevel> = new EnumType<DomainResponsibilityLevel>("DomainResponsibilityLevel");
export type DomainResponsibilityLevel =
  "ManagementLevel" |
  "SteeringLevel" |
  "ControlLevel" |
  "AdministrativeLevel" |
  "ExecutionLevel";

export namespace DomainResponsibilityMessage {
  export const PMFlex0OrganizationalChart: MessageKey = new MessageKey("DomainResponsibilityMessage", "PMFlex0OrganizationalChart");
  export const Level: MessageKey = new MessageKey("DomainResponsibilityMessage", "Level");
  export const Optional: MessageKey = new MessageKey("DomainResponsibilityMessage", "Optional");
  export const LevelShouldNotBeManagementLevel: MessageKey = new MessageKey("DomainResponsibilityMessage", "LevelShouldNotBeManagementLevel");
  export const AGB: MessageKey = new MessageKey("DomainResponsibilityMessage", "AGB");
  export const AppropriateDecisionMakingBody: MessageKey = new MessageKey("DomainResponsibilityMessage", "AppropriateDecisionMakingBody");
  export const StrategicDecisionsAndInvestments: MessageKey = new MessageKey("DomainResponsibilityMessage", "StrategicDecisionsAndInvestments");
  export const MakesStrategicDecisions: MessageKey = new MessageKey("DomainResponsibilityMessage", "MakesStrategicDecisions");
  export const AdditionallyReportToTheFollowing0: MessageKey = new MessageKey("DomainResponsibilityMessage", "AdditionallyReportToTheFollowing0");
  export const _0ManagementLevelOptional: MessageKey = new MessageKey("DomainResponsibilityMessage", "_0ManagementLevelOptional");
  export const OnlyActivateIfProjectStatusReportsAreToBePublished: MessageKey = new MessageKey("DomainResponsibilityMessage", "OnlyActivateIfProjectStatusReportsAreToBePublished");
  export const ConsolidatesProjectReportsFor0: MessageKey = new MessageKey("DomainResponsibilityMessage", "ConsolidatesProjectReportsFor0");
  export const GroupSelection: MessageKey = new MessageKey("DomainResponsibilityMessage", "GroupSelection");
  export const SelectTheGroupThatThisMemberBelongsTo: MessageKey = new MessageKey("DomainResponsibilityMessage", "SelectTheGroupThatThisMemberBelongsTo");
  export const RemoveMemberFromRole: MessageKey = new MessageKey("DomainResponsibilityMessage", "RemoveMemberFromRole");
  export const RemoveParent: MessageKey = new MessageKey("DomainResponsibilityMessage", "RemoveParent");
  export const Add0ForReportingTo: MessageKey = new MessageKey("DomainResponsibilityMessage", "Add0ForReportingTo");
  export const ParentIsNotSet: MessageKey = new MessageKey("DomainResponsibilityMessage", "ParentIsNotSet");
  export const Max1Person: MessageKey = new MessageKey("DomainResponsibilityMessage", "Max1Person");
  export const Governance: MessageKey = new MessageKey("DomainResponsibilityMessage", "Governance");
}

export namespace DomainResponsibilityOperation {
  export const Save : Operations.ExecuteSymbol<DomainResponsibilityEntity> = registerSymbol("Operation", "DomainResponsibilityOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainResponsibilityEntity> = registerSymbol("Operation", "DomainResponsibilityOperation.Delete");
}

export const MemberResponsibilityEntity: Type<MemberResponsibilityEntity> = new Type<MemberResponsibilityEntity>("MemberResponsibility");
export interface MemberResponsibilityEntity extends Entities.Entity {
  Type: "MemberResponsibility";
  member: Entities.Lite<Project.MemberEntity>;
  responsibility: Entities.Lite<DomainResponsibilityEntity>;
  responsibilityGroup: Entities.Lite<DomainResponsibilityGroupEntity> | null;
}

export namespace MemberResponsibilityOperation {
  export const Save : Operations.ExecuteSymbol<MemberResponsibilityEntity> = registerSymbol("Operation", "MemberResponsibilityOperation.Save");
  export const Delete : Operations.DeleteSymbol<MemberResponsibilityEntity> = registerSymbol("Operation", "MemberResponsibilityOperation.Delete");
}

export namespace ReportingParentQuery {
  export const Programs: QueryKey = new QueryKey("ReportingParentQuery", "Programs");
  export const Portfolios: QueryKey = new QueryKey("ReportingParentQuery", "Portfolios");
}

