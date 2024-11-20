//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Orders from '../Meros.Project/Orders/Meros.Project.Orders'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Templates from '../../Framework/Extensions/Signum.Mailing/Signum.Mailing.Templates'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'


export const CommunicationLetterEntity: Type<CommunicationLetterEntity> = new Type<CommunicationLetterEntity>("CommunicationLetter");
export interface CommunicationLetterEntity extends Entities.Entity {
  Type: "CommunicationLetter";
  project: Entities.Lite<Project.ProjectEntity> | null;
  orderProject: Entities.Lite<Orders.OrderProjectEntity> | null;
  date: string /*DateOnly*/;
  letterType: CommunicationLetterTypeEntity;
  title: string;
  description: string;
  items: Entities.MList<CommunicationLetterItemEmbedded>;
}

export module CommunicationLetterFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "CommunicationLetterFileType.Attachment");
}

export const CommunicationLetterItemEmbedded: Type<CommunicationLetterItemEmbedded> = new Type<CommunicationLetterItemEmbedded>("CommunicationLetterItemEmbedded");
export interface CommunicationLetterItemEmbedded extends Entities.EmbeddedEntity {
  Type: "CommunicationLetterItemEmbedded";
  name: string;
  description: string;
  internalLink: string | null;
  externalLink: string | null;
  attachment: Files.FilePathEmbedded | null;
}

export module CommunicationLetterMessage {
  export const ProjectCommunicationLetterEmailTemplateIsNotConfigured: MessageKey = new MessageKey("CommunicationLetterMessage", "ProjectCommunicationLetterEmailTemplateIsNotConfigured");
}

export module CommunicationLetterOperation {
  export const CreateCommunicationLetterFromOrderProject : Operations.ConstructSymbol_From<CommunicationLetterEntity, Orders.OrderProjectEntity> = registerSymbol("Operation", "CommunicationLetterOperation.CreateCommunicationLetterFromOrderProject");
  export const Save : Operations.ExecuteSymbol<CommunicationLetterEntity> = registerSymbol("Operation", "CommunicationLetterOperation.Save");
  export const SendEmail : Operations.ExecuteSymbol<CommunicationLetterEntity> = registerSymbol("Operation", "CommunicationLetterOperation.SendEmail");
  export const Delete : Operations.DeleteSymbol<CommunicationLetterEntity> = registerSymbol("Operation", "CommunicationLetterOperation.Delete");
}

export const CommunicationLetterTypeEntity: Type<CommunicationLetterTypeEntity> = new Type<CommunicationLetterTypeEntity>("CommunicationLetterType");
export interface CommunicationLetterTypeEntity extends Entities.Entity {
  Type: "CommunicationLetterType";
  name: string;
}

export module CommunicationLetterTypeOperation {
  export const Save : Operations.ExecuteSymbol<CommunicationLetterTypeEntity> = registerSymbol("Operation", "CommunicationLetterTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<CommunicationLetterTypeEntity> = registerSymbol("Operation", "CommunicationLetterTypeOperation.Delete");
}

export const DocumentQMCommentEntity: Type<DocumentQMCommentEntity> = new Type<DocumentQMCommentEntity>("DocumentQMComment");
export interface DocumentQMCommentEntity extends Entities.Entity {
  Type: "DocumentQMComment";
  document: Entities.Lite<DocumentQMEntity>;
  date: string /*DateTime*/;
  user: Entities.Lite<Authorization.UserEntity>;
  text: string;
}

export module DocumentQMCommentOperation {
  export const Create : Operations.ConstructSymbol_Simple<DocumentQMCommentEntity> = registerSymbol("Operation", "DocumentQMCommentOperation.Create");
  export const Save : Operations.ExecuteSymbol<DocumentQMCommentEntity> = registerSymbol("Operation", "DocumentQMCommentOperation.Save");
  export const Delete : Operations.DeleteSymbol<DocumentQMCommentEntity> = registerSymbol("Operation", "DocumentQMCommentOperation.Delete");
}

export const DocumentQMCriteriaEntity: Type<DocumentQMCriteriaEntity> = new Type<DocumentQMCriteriaEntity>("DocumentQMCriteria");
export interface DocumentQMCriteriaEntity extends Entities.Entity {
  Type: "DocumentQMCriteria";
  document: Entities.Lite<DocumentQMEntity>;
  name: string;
  description: string | null;
  link: string | null;
}

export module DocumentQMCriteriaOperation {
  export const Save : Operations.ExecuteSymbol<DocumentQMCriteriaEntity> = registerSymbol("Operation", "DocumentQMCriteriaOperation.Save");
  export const Delete : Operations.DeleteSymbol<DocumentQMCriteriaEntity> = registerSymbol("Operation", "DocumentQMCriteriaOperation.Delete");
}

export const DocumentQMEntity: Type<DocumentQMEntity> = new Type<DocumentQMEntity>("DocumentQM");
export interface DocumentQMEntity extends Entities.Entity {
  Type: "DocumentQM";
  project: Entities.Lite<Project.ProjectEntity> | null;
  orderProject: Entities.Lite<Orders.OrderProjectEntity> | null;
  type: Entities.Lite<DocumentTypeEntity>;
  name: string | null;
  description: string | null;
  versionNumber: number | null;
  contentStatus: string | null;
  responsibleForDelivering: Entities.Lite<Project.IProjectMember> | null;
  responsibleForAcceptance: Entities.Lite<Project.IProjectMember> | null;
  qMStatus: DocumentQMStatus | null;
  link: string | null;
  criterias: Entities.MList<DocumentTypeCriteriaEntity>;
  documentCriterias: Entities.MList<DocumentQMCriteriaEntity>;
  attachments: Entities.MList<Files.FilePathEmbedded>;
}

export module DocumentQMFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "DocumentQMFileType.Attachment");
}

export module DocumentQMMessage {
  export const Comments: MessageKey = new MessageKey("DocumentQMMessage", "Comments");
  export const OpenLink: MessageKey = new MessageKey("DocumentQMMessage", "OpenLink");
}

export module DocumentQMOperation {
  export const CreateDocumentQMFromOrderProject : Operations.ConstructSymbol_From<DocumentQMEntity, Orders.OrderProjectEntity> = registerSymbol("Operation", "DocumentQMOperation.CreateDocumentQMFromOrderProject");
  export const Save : Operations.ExecuteSymbol<DocumentQMEntity> = registerSymbol("Operation", "DocumentQMOperation.Save");
  export const Delete : Operations.DeleteSymbol<DocumentQMEntity> = registerSymbol("Operation", "DocumentQMOperation.Delete");
  export const CreateISODocuments : Operations.ExecuteSymbol<Orders.OrderProjectEntity> = registerSymbol("Operation", "DocumentQMOperation.CreateISODocuments");
}

export const DocumentQMStatus: EnumType<DocumentQMStatus> = new EnumType<DocumentQMStatus>("DocumentQMStatus");
export type DocumentQMStatus =
  "Draft" |
  "ForAcceptance" |
  "RejectedI" |
  "RejectedII" |
  "Escalation" |
  "Accepted";

export const DocumentTypeCriteriaEntity: Type<DocumentTypeCriteriaEntity> = new Type<DocumentTypeCriteriaEntity>("DocumentTypeCriteria");
export interface DocumentTypeCriteriaEntity extends Entities.Entity {
  Type: "DocumentTypeCriteria";
  documentType: Entities.Lite<DocumentTypeEntity>;
  name: string;
  description: string | null;
  link: string | null;
}

export module DocumentTypeCriteriaOperation {
  export const Save : Operations.ExecuteSymbol<DocumentTypeCriteriaEntity> = registerSymbol("Operation", "DocumentTypeCriteriaOperation.Save");
  export const Delete : Operations.DeleteSymbol<DocumentTypeCriteriaEntity> = registerSymbol("Operation", "DocumentTypeCriteriaOperation.Delete");
}

export const DocumentTypeEntity: Type<DocumentTypeEntity> = new Type<DocumentTypeEntity>("DocumentType");
export interface DocumentTypeEntity extends Entities.Entity {
  Type: "DocumentType";
  name: string;
}

export module DocumentTypeOperation {
  export const Save : Operations.ExecuteSymbol<DocumentTypeEntity> = registerSymbol("Operation", "DocumentTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<DocumentTypeEntity> = registerSymbol("Operation", "DocumentTypeOperation.Delete");
}

export const ISO9001ProjectType: EnumType<ISO9001ProjectType> = new EnumType<ISO9001ProjectType>("ISO9001ProjectType");
export type ISO9001ProjectType =
  "ISO9001UseSEF" |
  "ISO9001UseBFP" |
  "InternalProject" |
  "NoISO9001Project";

export const ISO9001SettingsEmbedded: Type<ISO9001SettingsEmbedded> = new Type<ISO9001SettingsEmbedded>("ISO9001SettingsEmbedded");
export interface ISO9001SettingsEmbedded extends Entities.EmbeddedEntity {
  Type: "ISO9001SettingsEmbedded";
  isAgile: boolean;
  hasMoreThanTwoMembers: boolean;
  isMoreThan40KService: boolean;
  projectInExteranlResponsibility: boolean;
  responsiblePerson: string | null;
  iSO9001ProjectType: ISO9001ProjectType;
  iSOReportCreator: Entities.Lite<Authorization.UserEntity> | null;
}

export const ISODocumentEmbedded: Type<ISODocumentEmbedded> = new Type<ISODocumentEmbedded>("ISODocumentEmbedded");
export interface ISODocumentEmbedded extends Entities.EmbeddedEntity {
  Type: "ISODocumentEmbedded";
  lastStatus: Project.ProjectProgressType | null;
  status: Project.ProjectProgressType;
  comment: string | null;
}

export const ISODocumentSettingEntity: Type<ISODocumentSettingEntity> = new Type<ISODocumentSettingEntity>("ISODocumentSetting");
export interface ISODocumentSettingEntity extends Entities.Entity {
  Type: "ISODocumentSetting";
  type: ISO9001ProjectType;
  documents: Entities.MList<ISODocumentTypeEmbedded>;
}

export module ISODocumentSettingOperation {
  export const Save : Operations.ExecuteSymbol<ISODocumentSettingEntity> = registerSymbol("Operation", "ISODocumentSettingOperation.Save");
  export const Delete : Operations.DeleteSymbol<ISODocumentSettingEntity> = registerSymbol("Operation", "ISODocumentSettingOperation.Delete");
}

export const ISODocumentTypeEmbedded: Type<ISODocumentTypeEmbedded> = new Type<ISODocumentTypeEmbedded>("ISODocumentTypeEmbedded");
export interface ISODocumentTypeEmbedded extends Entities.EmbeddedEntity {
  Type: "ISODocumentTypeEmbedded";
  type: Entities.Lite<DocumentTypeEntity>;
  name: string;
}

export const ISOReportEntity: Type<ISOReportEntity> = new Type<ISOReportEntity>("ISOReport");
export interface ISOReportEntity extends Entities.Entity {
  Type: "ISOReport";
  reportDate: string /*DateOnly*/;
  createdBy: Entities.Lite<Authorization.UserEntity>;
  project: Entities.Lite<Project.ProjectEntity> | null;
  orderProject: Entities.Lite<Orders.OrderProjectEntity> | null;
  navisionNumber: string | null;
  offeringGroupFolder: ISODocumentEmbedded;
  reportingGroupFolder: ISODocumentEmbedded;
  configurationGroupFolder: ISODocumentEmbedded;
  logisticGroupFolder: ISODocumentEmbedded;
  planningGroupFolder: ISODocumentEmbedded;
  offerOrCalculation: ISODocumentEmbedded;
  order: ISODocumentEmbedded;
  sample2ChangeProcedure: ISODocumentEmbedded;
  proofOfPerformance: ISODocumentEmbedded;
  kickOffOrInitialSprintPlanning: ISODocumentEmbedded;
  backlogReference: ISODocumentEmbedded;
  listOfContactPersons: ISODocumentEmbedded;
  iSODocuments: Project.ProjectProgressType;
  iSOFolder: Project.ProjectProgressType;
  fileLocationLink: string;
  comment: string | null;
}

export module ISOReportMessage {
  export const ISODocuments: MessageKey = new MessageKey("ISOReportMessage", "ISODocuments");
  export const ISOMandatoryFolders: MessageKey = new MessageKey("ISOReportMessage", "ISOMandatoryFolders");
  export const OpenFileLocation: MessageKey = new MessageKey("ISOReportMessage", "OpenFileLocation");
  export const OfferingAndContracting: MessageKey = new MessageKey("ISOReportMessage", "OfferingAndContracting");
  export const OfferingAndContractManagement: MessageKey = new MessageKey("ISOReportMessage", "OfferingAndContractManagement");
  export const Contracts: MessageKey = new MessageKey("ISOReportMessage", "Contracts");
  export const ChangeContracts: MessageKey = new MessageKey("ISOReportMessage", "ChangeContracts");
  export const Reporting: MessageKey = new MessageKey("ISOReportMessage", "Reporting");
  export const PerformanceRecords: MessageKey = new MessageKey("ISOReportMessage", "PerformanceRecords");
  export const Protocols: MessageKey = new MessageKey("ISOReportMessage", "Protocols");
  export const StatusReports: MessageKey = new MessageKey("ISOReportMessage", "StatusReports");
  export const ConfigurationAndChangeManagement: MessageKey = new MessageKey("ISOReportMessage", "ConfigurationAndChangeManagement");
  export const PreparationChangeProcedures: MessageKey = new MessageKey("ISOReportMessage", "PreparationChangeProcedures");
  export const LogisticsElements: MessageKey = new MessageKey("ISOReportMessage", "LogisticsElements");
  export const Concepts: MessageKey = new MessageKey("ISOReportMessage", "Concepts");
  export const Documentation: MessageKey = new MessageKey("ISOReportMessage", "Documentation");
  export const PlanningAndControl: MessageKey = new MessageKey("ISOReportMessage", "PlanningAndControl");
  export const Organization: MessageKey = new MessageKey("ISOReportMessage", "Organization");
  export const RiskManagement: MessageKey = new MessageKey("ISOReportMessage", "RiskManagement");
  export const NoComment: MessageKey = new MessageKey("ISOReportMessage", "NoComment");
  export const Previous: MessageKey = new MessageKey("ISOReportMessage", "Previous");
  export const Next: MessageKey = new MessageKey("ISOReportMessage", "Next");
}

export module ISOReportOperation {
  export const CreateISOReportFromOrderProject : Operations.ConstructSymbol_From<ISOReportEntity, Orders.OrderProjectEntity> = registerSymbol("Operation", "ISOReportOperation.CreateISOReportFromOrderProject");
  export const Clone : Operations.ConstructSymbol_From<ISOReportEntity, ISOReportEntity> = registerSymbol("Operation", "ISOReportOperation.Clone");
  export const Save : Operations.ExecuteSymbol<ISOReportEntity> = registerSymbol("Operation", "ISOReportOperation.Save");
  export const Delete : Operations.DeleteSymbol<ISOReportEntity> = registerSymbol("Operation", "ISOReportOperation.Delete");
}

export const ProjectCommunicationLetterMixin: Type<ProjectCommunicationLetterMixin> = new Type<ProjectCommunicationLetterMixin>("ProjectCommunicationLetterMixin");
export interface ProjectCommunicationLetterMixin extends Entities.MixinEntity {
  Type: "ProjectCommunicationLetterMixin";
  communicationLetterEmailTemplate: Entities.Lite<Templates.EmailTemplateEntity> | null;
}

export const ProjectIsoMixin: Type<ProjectIsoMixin> = new Type<ProjectIsoMixin>("ProjectIsoMixin");
export interface ProjectIsoMixin extends Entities.MixinEntity {
  Type: "ProjectIsoMixin";
  iSO9001Settings: ISO9001SettingsEmbedded | null;
}

export module ProjectIsoTask {
  export const SetISOSetting : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "ProjectIsoTask.SetISOSetting");
}

