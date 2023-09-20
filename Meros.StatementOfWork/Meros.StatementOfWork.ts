<<<<<<< HEAD
//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'


export const StatementOfWorkEntity = new Type<StatementOfWorkEntity>("StatementOfWork");
export interface StatementOfWorkEntity extends Entities.Entity {
  Type: "StatementOfWork";
  customer: Entities.Lite<Customers.CustomerEntity>;
  name: string;
  duration: number;
  numberOfUsers: number;
  targetGroup: TextBlockEntity | null;
  areaOfApplication: TextBlockEntity | null;
  confidentiality: TextBlockEntity | null;
  wordTemplate: Entities.Lite<Word.WordTemplateEntity> | null;
  services: Entities.MList<StatementOfWorkServiceEntity>;
  contractValue: number;
  perDayPrice: number;
}

export module StatementOfWorkMessage {
  export const CloneOf0 = new MessageKey("StatementOfWorkMessage", "CloneOf0");
  export const ThisServiceTemplateIsUsed = new MessageKey("StatementOfWorkMessage", "ThisServiceTemplateIsUsed");
  export const ThisTemplateIsUsed = new MessageKey("StatementOfWorkMessage", "ThisTemplateIsUsed");
  export const CloneAndEdit = new MessageKey("StatementOfWorkMessage", "CloneAndEdit");
  export const NewStatementOfWorkName = new MessageKey("StatementOfWorkMessage", "NewStatementOfWorkName");
  export const ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere = new MessageKey("StatementOfWorkMessage", "ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere");
  export const BasicValue = new MessageKey("StatementOfWorkMessage", "BasicValue");
  export const MonthlyRate = new MessageKey("StatementOfWorkMessage", "MonthlyRate");
  export const AnnualValue = new MessageKey("StatementOfWorkMessage", "AnnualValue");
  export const ContractValue = new MessageKey("StatementOfWorkMessage", "ContractValue");
  export const StaffContractValue = new MessageKey("StatementOfWorkMessage", "StaffContractValue");
  export const StaffAnnualValue = new MessageKey("StatementOfWorkMessage", "StaffAnnualValue");
  export const StaffMonthlyRate = new MessageKey("StatementOfWorkMessage", "StaffMonthlyRate");
  export const StaffBasicValue = new MessageKey("StatementOfWorkMessage", "StaffBasicValue");
  export const PerDayPriceIsNotConfigured = new MessageKey("StatementOfWorkMessage", "PerDayPriceIsNotConfigured");
}

export const StatementOfWorkModel = new Type<StatementOfWorkModel>("StatementOfWorkModel");
export interface StatementOfWorkModel extends Entities.ModelEntity {
  Type: "StatementOfWorkModel";
  name: string;
  customer: Entities.Lite<Customers.CustomerEntity>;
  numberOfUsers: number;
  requiredServices: Entities.MList<Entities.Lite<StatementOfWorkServiceTemplateEntity>>;
}

export module StatementOfWorkOperation {
  export const Create : Operations.ConstructSymbol_Simple<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Create");
  export const Clone : Operations.ConstructSymbol_From<StatementOfWorkEntity, StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Clone");
  export const Save : Operations.ExecuteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Delete");
}

export const StatementOfWorkServiceEntity = new Type<StatementOfWorkServiceEntity>("StatementOfWorkService");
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

export module StatementOfWorkServiceOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkServiceEntity> = registerSymbol("Operation", "StatementOfWorkServiceOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkServiceEntity> = registerSymbol("Operation", "StatementOfWorkServiceOperation.Delete");
}

export const StatementOfWorkServiceTemplateEntity = new Type<StatementOfWorkServiceTemplateEntity>("StatementOfWorkServiceTemplate");
export interface StatementOfWorkServiceTemplateEntity extends Entities.Entity {
  Type: "StatementOfWorkServiceTemplate";
  name: string;
  initialSituation: TextBlockEntity | null;
  scopeOfService: TextBlockEntity | null;
  boundary: TextBlockEntity | null;
  contribute: TextBlockEntity | null;
  dependencies: TextBlockEntity | null;
  assumptions: TextBlockEntity | null;
  ticketPrice: number;
}

export module StatementOfWorkServiceTemplateOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Delete");
}

export const TextBlockEntity = new Type<TextBlockEntity>("TextBlock");
export interface TextBlockEntity extends Entities.Entity {
  Type: "TextBlock";
  name: string;
  parent: Entities.Lite<Entities.Entity> | null;
  property: Basics.PropertyRouteEntity;
  text: string;
}

=======
//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'


export const StatementOfWorkEntity = new Type<StatementOfWorkEntity>("StatementOfWork");
export interface StatementOfWorkEntity extends Entities.Entity {
  Type: "StatementOfWork";
  customer: Entities.Lite<Customers.CustomerEntity>;
  name: string;
  duration: number;
  numberOfUsers: number;
  targetGroup: TextBlockEntity | null;
  areaOfApplication: TextBlockEntity | null;
  confidentiality: TextBlockEntity | null;
  wordTemplate: Entities.Lite<Word.WordTemplateEntity> | null;
  services: Entities.MList<StatementOfWorkServiceEntity>;
  contractValue: number;
  perDayPrice: number;
}

export module StatementOfWorkMessage {
  export const CloneOf0 = new MessageKey("StatementOfWorkMessage", "CloneOf0");
  export const ThisServiceTemplateIsUsed = new MessageKey("StatementOfWorkMessage", "ThisServiceTemplateIsUsed");
  export const ThisTemplateIsUsed = new MessageKey("StatementOfWorkMessage", "ThisTemplateIsUsed");
  export const CloneAndEdit = new MessageKey("StatementOfWorkMessage", "CloneAndEdit");
  export const NewStatementOfWorkName = new MessageKey("StatementOfWorkMessage", "NewStatementOfWorkName");
  export const ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere = new MessageKey("StatementOfWorkMessage", "ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere");
  export const BasicValue = new MessageKey("StatementOfWorkMessage", "BasicValue");
  export const MonthlyRate = new MessageKey("StatementOfWorkMessage", "MonthlyRate");
  export const AnnualValue = new MessageKey("StatementOfWorkMessage", "AnnualValue");
  export const ContractValue = new MessageKey("StatementOfWorkMessage", "ContractValue");
  export const StaffContractValue = new MessageKey("StatementOfWorkMessage", "StaffContractValue");
  export const StaffAnnualValue = new MessageKey("StatementOfWorkMessage", "StaffAnnualValue");
  export const StaffMonthlyRate = new MessageKey("StatementOfWorkMessage", "StaffMonthlyRate");
  export const StaffBasicValue = new MessageKey("StatementOfWorkMessage", "StaffBasicValue");
  export const PerDayPriceIsNotConfigured = new MessageKey("StatementOfWorkMessage", "PerDayPriceIsNotConfigured");
}

export const StatementOfWorkModel = new Type<StatementOfWorkModel>("StatementOfWorkModel");
export interface StatementOfWorkModel extends Entities.ModelEntity {
  Type: "StatementOfWorkModel";
  name: string;
  customer: Entities.Lite<Customers.CustomerEntity>;
  numberOfUsers: number;
  requiredServices: Entities.MList<Entities.Lite<StatementOfWorkServiceTemplateEntity>>;
}

export module StatementOfWorkOperation {
  export const Create : Operations.ConstructSymbol_Simple<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Create");
  export const Clone : Operations.ConstructSymbol_From<StatementOfWorkEntity, StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Clone");
  export const Save : Operations.ExecuteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Delete");
}

export const StatementOfWorkServiceEntity = new Type<StatementOfWorkServiceEntity>("StatementOfWorkService");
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

export module StatementOfWorkServiceOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkServiceEntity> = registerSymbol("Operation", "StatementOfWorkServiceOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkServiceEntity> = registerSymbol("Operation", "StatementOfWorkServiceOperation.Delete");
}

export const StatementOfWorkServiceTemplateEntity = new Type<StatementOfWorkServiceTemplateEntity>("StatementOfWorkServiceTemplate");
export interface StatementOfWorkServiceTemplateEntity extends Entities.Entity {
  Type: "StatementOfWorkServiceTemplate";
  name: string;
  initialSituation: TextBlockEntity | null;
  scopeOfService: TextBlockEntity | null;
  boundary: TextBlockEntity | null;
  contribute: TextBlockEntity | null;
  dependencies: TextBlockEntity | null;
  assumptions: TextBlockEntity | null;
  ticketPrice: number;
}

export module StatementOfWorkServiceTemplateOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Delete");
}

export const TextBlockEntity = new Type<TextBlockEntity>("TextBlock");
export interface TextBlockEntity extends Entities.Entity {
  Type: "TextBlock";
  name: string;
  parent: Entities.Lite<Entities.Entity> | null;
  property: Basics.PropertyRouteEntity;
  text: string;
}

>>>>>>> f109cf0ca72044275a63129e503fda8418b95dcf
