//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


export const StatementOfWorkEntity: Type<StatementOfWorkEntity> = new Type<StatementOfWorkEntity>("StatementOfWork");
export interface StatementOfWorkEntity extends Entities.Entity {
  Type: "StatementOfWork";
  customer: Entities.Lite<Customers.CustomerEntity>;
  name: string;
  duration: number;
  numberOfUsers: number;
  wordTemplate: Entities.Lite<Word.WordTemplateEntity> | null;
  services: Entities.MList<StatementOfWorkServiceEntity>;
  contractValue: number;
  perDayPrice: number | null;
  generatedFile: Files.FilePathEmbedded | null;
  editors: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export namespace StatementOfWorkFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "StatementOfWorkFileType.ReportFile");
}

export namespace StatementOfWorkMessage {
  export const CloneOf0: MessageKey = new MessageKey("StatementOfWorkMessage", "CloneOf0");
  export const ThisServiceTemplateIsUsed: MessageKey = new MessageKey("StatementOfWorkMessage", "ThisServiceTemplateIsUsed");
  export const ThisTemplateIsUsed: MessageKey = new MessageKey("StatementOfWorkMessage", "ThisTemplateIsUsed");
  export const CloneAndEdit: MessageKey = new MessageKey("StatementOfWorkMessage", "CloneAndEdit");
  export const NewStatementOfWorkName: MessageKey = new MessageKey("StatementOfWorkMessage", "NewStatementOfWorkName");
  export const ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere: MessageKey = new MessageKey("StatementOfWorkMessage", "ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere");
  export const BasicValue: MessageKey = new MessageKey("StatementOfWorkMessage", "BasicValue");
  export const MonthlyRate: MessageKey = new MessageKey("StatementOfWorkMessage", "MonthlyRate");
  export const AnnualValue: MessageKey = new MessageKey("StatementOfWorkMessage", "AnnualValue");
  export const ContractValue: MessageKey = new MessageKey("StatementOfWorkMessage", "ContractValue");
  export const StaffContractValue: MessageKey = new MessageKey("StatementOfWorkMessage", "StaffContractValue");
  export const StaffAnnualValue: MessageKey = new MessageKey("StatementOfWorkMessage", "StaffAnnualValue");
  export const StaffMonthlyRate: MessageKey = new MessageKey("StatementOfWorkMessage", "StaffMonthlyRate");
  export const StaffBasicValue: MessageKey = new MessageKey("StatementOfWorkMessage", "StaffBasicValue");
  export const PerDayPriceIsNotConfigured: MessageKey = new MessageKey("StatementOfWorkMessage", "PerDayPriceIsNotConfigured");
  export const StartingFee: MessageKey = new MessageKey("StatementOfWorkMessage", "StartingFee");
  export const ContractStartingFee: MessageKey = new MessageKey("StatementOfWorkMessage", "ContractStartingFee");
  export const OriginPrice: MessageKey = new MessageKey("StatementOfWorkMessage", "OriginPrice");
  export const CustomerMonthlyRate: MessageKey = new MessageKey("StatementOfWorkMessage", "CustomerMonthlyRate");
  export const Calculations: MessageKey = new MessageKey("StatementOfWorkMessage", "Calculations");
  export const Texts: MessageKey = new MessageKey("StatementOfWorkMessage", "Texts");
  export const ThereAreSomeNewServicesFirstSaveStatementOfWorkToSeeServiceList: MessageKey = new MessageKey("StatementOfWorkMessage", "ThereAreSomeNewServicesFirstSaveStatementOfWorkToSeeServiceList");
  export const TheServiceTemplateIsNewPleaseSaveThenYouCanModifyTheTexts: MessageKey = new MessageKey("StatementOfWorkMessage", "TheServiceTemplateIsNewPleaseSaveThenYouCanModifyTheTexts");
}

export const StatementOfWorkModel: Type<StatementOfWorkModel> = new Type<StatementOfWorkModel>("StatementOfWorkModel");
export interface StatementOfWorkModel extends Entities.ModelEntity {
  Type: "StatementOfWorkModel";
  name: string;
  customer: Entities.Lite<Customers.CustomerEntity>;
  numberOfUsers: number;
  requiredServices: Entities.MList<Entities.Lite<StatementOfWorkServiceTemplateEntity>>;
}

export namespace StatementOfWorkOperation {
  export const Create : Operations.ConstructSymbol_Simple<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Create");
  export const Clone : Operations.ConstructSymbol_From<StatementOfWorkEntity, StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Clone");
  export const Save : Operations.ExecuteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Save");
  export const Generate : Operations.ExecuteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Generate");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Delete");
}

export const StatementOfWorkServiceEntity: Type<StatementOfWorkServiceEntity> = new Type<StatementOfWorkServiceEntity>("StatementOfWorkService");
export interface StatementOfWorkServiceEntity extends Entities.Entity {
  Type: "StatementOfWorkService";
  parent: Entities.Lite<StatementOfWorkEntity>;
  serviceTemplate: Entities.Lite<StatementOfWorkServiceTemplateEntity>;
  initialSituation: TextBlockEntity | null;
  scopeOfService: TextBlockEntity | null;
  boundary: TextBlockEntity | null;
  contribute: TextBlockEntity | null;
  dependencies: TextBlockEntity | null;
  assumptions: TextBlockEntity | null;
  ticketPrice: number;
  numberOfUsers: number;
  requiredStaff: number;
  order: number;
}

export namespace StatementOfWorkServiceOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkServiceEntity> = registerSymbol("Operation", "StatementOfWorkServiceOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkServiceEntity> = registerSymbol("Operation", "StatementOfWorkServiceOperation.Delete");
}

export const StatementOfWorkServiceTemplateEntity: Type<StatementOfWorkServiceTemplateEntity> = new Type<StatementOfWorkServiceTemplateEntity>("StatementOfWorkServiceTemplate");
export interface StatementOfWorkServiceTemplateEntity extends Entities.Entity {
  Type: "StatementOfWorkServiceTemplate";
  code: string | null;
  name: string;
  initialSituation: TextBlockEntity | null;
  scopeOfService: TextBlockEntity | null;
  boundary: TextBlockEntity | null;
  contribute: TextBlockEntity | null;
  dependencies: TextBlockEntity | null;
  assumptions: TextBlockEntity | null;
  ticketPrice: number;
}

export namespace StatementOfWorkServiceTemplateOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Delete");
}

export const TextBlockEntity: Type<TextBlockEntity> = new Type<TextBlockEntity>("TextBlock");
export interface TextBlockEntity extends Entities.Entity {
  Type: "TextBlock";
  name: string;
  origin: Entities.Lite<Entities.Entity> | null;
  property: Basics.PropertyRouteEntity;
  text: string;
}

