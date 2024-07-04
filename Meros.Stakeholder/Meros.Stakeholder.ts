//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Project from '../Meros.Project/Meros.Project'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'


export const ProjectStakeholderMixin: Type<ProjectStakeholderMixin> = new Type<ProjectStakeholderMixin>("ProjectStakeholderMixin");
export interface ProjectStakeholderMixin extends Entities.MixinEntity {
  Type: "ProjectStakeholderMixin";
  stakeholderStrategies: StakeholderStrategyEmbedded | null;
}

export const ProjectStakeholderTemplateEntity: Type<ProjectStakeholderTemplateEntity> = new Type<ProjectStakeholderTemplateEntity>("ProjectStakeholderTemplate");
export interface ProjectStakeholderTemplateEntity extends Entities.Entity {
  Type: "ProjectStakeholderTemplate";
  project: Entities.Lite<Project.ProjectEntity>;
  template: Entities.Lite<Word.WordTemplateEntity>;
}

export module ProjectStakeholderTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ProjectStakeholderTemplateEntity> = registerSymbol("Operation", "ProjectStakeholderTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProjectStakeholderTemplateEntity> = registerSymbol("Operation", "ProjectStakeholderTemplateOperation.Delete");
}

export const StakeholderAffectednessType: EnumType<StakeholderAffectednessType> = new EnumType<StakeholderAffectednessType>("StakeholderAffectednessType");
export type StakeholderAffectednessType =
  "Positive" |
  "Negative";

export const StakeholderBehavioralStrategy: EnumType<StakeholderBehavioralStrategy> = new EnumType<StakeholderBehavioralStrategy>("StakeholderBehavioralStrategy");
export type StakeholderBehavioralStrategy =
  "Observed" |
  "Satisfied" |
  "Informed" |
  "CloselyManaged";

export const StakeholderConfilictLevel: EnumType<StakeholderConfilictLevel> = new EnumType<StakeholderConfilictLevel>("StakeholderConfilictLevel");
export type StakeholderConfilictLevel =
  "Low" |
  "Medium" |
  "High";

export const StakeholderContactGroup: EnumType<StakeholderContactGroup> = new EnumType<StakeholderContactGroup>("StakeholderContactGroup");
export type StakeholderContactGroup =
  "Bechtle" |
  "Customer" |
  "Supplier";

export const StakeholderDegreeOfAffectedness: EnumType<StakeholderDegreeOfAffectedness> = new EnumType<StakeholderDegreeOfAffectedness>("StakeholderDegreeOfAffectedness");
export type StakeholderDegreeOfAffectedness =
  "Neutral" |
  "VeryLow" |
  "Low" |
  "Medium" |
  "High" |
  "VeryHigh";

export const StakeholderEntity: Type<StakeholderEntity> = new Type<StakeholderEntity>("Stakeholder");
export interface StakeholderEntity extends Entities.Entity {
  Type: "Stakeholder";
  project: Entities.Lite<Project.ProjectEntity>;
  projectMember: Entities.Lite<Project.IProjectMember> | null;
  name: string;
  role: string;
  email: string | null;
  email2: string | null;
  phone: string | null;
  preferredCommunicationType: string | null;
  degreeOfAffectedness: StakeholderDegreeOfAffectedness | null;
  typeOfAffectedness: StakeholderAffectednessType | null;
  degreeOfInfluenceOrPower: StakeholderDegreeOfAffectedness | null;
  potentialForConflict: StakeholderConfilictLevel | null;
  expectations: string | null;
  behavioralStrategy: StakeholderBehavioralStrategy | null;
  responsible: Entities.Lite<Authorization.UserEntity> | null;
  partnershipInclusionMeasure: string | null;
  listeningReactiveMeasure: string | null;
  restrictiveListeningMeasure: string | null;
  contactGroup: StakeholderContactGroup;
}

export const StakeholderLogEntity: Type<StakeholderLogEntity> = new Type<StakeholderLogEntity>("StakeholderLog");
export interface StakeholderLogEntity extends Entities.Entity {
  Type: "StakeholderLog";
  stakeholder: Entities.Lite<StakeholderEntity>;
  date: string /*DateOnly*/;
  comment: string;
}

export module StakeholderLogOperation {
  export const Create : Operations.ConstructSymbol_Simple<StakeholderLogEntity> = registerSymbol("Operation", "StakeholderLogOperation.Create");
  export const Save : Operations.ExecuteSymbol<StakeholderLogEntity> = registerSymbol("Operation", "StakeholderLogOperation.Save");
  export const Delete : Operations.DeleteSymbol<StakeholderLogEntity> = registerSymbol("Operation", "StakeholderLogOperation.Delete");
}

export module StakeholderMessage {
  export const StakeholderManagement: MessageKey = new MessageKey("StakeholderMessage", "StakeholderManagement");
  export const Identification: MessageKey = new MessageKey("StakeholderMessage", "Identification");
  export const MeasurePlanning: MessageKey = new MessageKey("StakeholderMessage", "MeasurePlanning");
  export const InfluenceLevel: MessageKey = new MessageKey("StakeholderMessage", "InfluenceLevel");
  export const AffectednessLevel: MessageKey = new MessageKey("StakeholderMessage", "AffectednessLevel");
  export const PositiveStakeholders: MessageKey = new MessageKey("StakeholderMessage", "PositiveStakeholders");
  export const NegativeStakeholders: MessageKey = new MessageKey("StakeholderMessage", "NegativeStakeholders");
  export const StrategyDescription: MessageKey = new MessageKey("StakeholderMessage", "StrategyDescription");
  export const BechtleContacts: MessageKey = new MessageKey("StakeholderMessage", "BechtleContacts");
  export const CustomerContacts: MessageKey = new MessageKey("StakeholderMessage", "CustomerContacts");
  export const SupplierContacts: MessageKey = new MessageKey("StakeholderMessage", "SupplierContacts");
  export const ExportContactList: MessageKey = new MessageKey("StakeholderMessage", "ExportContactList");
  export const HasStakeHolderAccess: MessageKey = new MessageKey("StakeholderMessage", "HasStakeHolderAccess");
  export const ThereIsNotAnyStakeholdersForThisProject: MessageKey = new MessageKey("StakeholderMessage", "ThereIsNotAnyStakeholdersForThisProject");
  export const PleaseSelectTheEmailRecipientsFromStakeholdersList: MessageKey = new MessageKey("StakeholderMessage", "PleaseSelectTheEmailRecipientsFromStakeholdersList");
}

export const StakeholderModel: Type<StakeholderModel> = new Type<StakeholderModel>("StakeholderModel");
export interface StakeholderModel extends Entities.ModelEntity {
  Type: "StakeholderModel";
  project: Entities.Lite<Project.ProjectEntity>;
}

export module StakeholderOperation {
  export const Save : Operations.ExecuteSymbol<StakeholderEntity> = registerSymbol("Operation", "StakeholderOperation.Save");
  export const Delete : Operations.DeleteSymbol<StakeholderEntity> = registerSymbol("Operation", "StakeholderOperation.Delete");
}

export module StakeholderPermission {
  export const AccessToStakeholder : Basics.PermissionSymbol = registerSymbol("Permission", "StakeholderPermission.AccessToStakeholder");
}

export const StakeholderStrategyEmbedded: Type<StakeholderStrategyEmbedded> = new Type<StakeholderStrategyEmbedded>("StakeholderStrategyEmbedded");
export interface StakeholderStrategyEmbedded extends Entities.EmbeddedEntity {
  Type: "StakeholderStrategyEmbedded";
  observed: string | null;
  satisfied: string | null;
  informed: string | null;
  closelyManaged: string | null;
}

