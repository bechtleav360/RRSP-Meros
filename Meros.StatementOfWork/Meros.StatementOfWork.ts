//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Customers from '../Meros.Project/Customers/Meros.Project.Customers'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'


export const ServiceTemplateEntity = new Type<ServiceTemplateEntity>("ServiceTemplate");
export interface ServiceTemplateEntity extends Entities.Entity {
  Type: "ServiceTemplate";
  name: string;
  parent: Entities.Lite<StatementOfWorkTemplateEntity>;
  order: number;
  initialSituation: TextBlockEntity;
  scopeOfService: TextBlockEntity;
  boundary: TextBlockEntity;
  contribute: TextBlockEntity;
  dependencies: TextBlockEntity;
  assumptions: TextBlockEntity;
  price: number;
}

export module ServiceTemplateOperation {
  export const Save : Operations.ExecuteSymbol<ServiceTemplateEntity> = registerSymbol("Operation", "ServiceTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<ServiceTemplateEntity> = registerSymbol("Operation", "ServiceTemplateOperation.Delete");
}

export const SOWServiceEmbedded = new Type<SOWServiceEmbedded>("SOWServiceEmbedded");
export interface SOWServiceEmbedded extends Entities.EmbeddedEntity {
  Type: "SOWServiceEmbedded";
  serviceTemplate: Entities.Lite<ServiceTemplateEntity>;
  initialSituation: TextBlockEntity;
  scopeOfService: TextBlockEntity;
  boundary: TextBlockEntity;
  contribute: TextBlockEntity;
  dependencies: TextBlockEntity;
  assumptions: TextBlockEntity;
  price: number;
  numberOfUsers: number;
}

export const StatementOfWorkEntity = new Type<StatementOfWorkEntity>("StatementOfWork");
export interface StatementOfWorkEntity extends Entities.Entity {
  Type: "StatementOfWork";
  customer: Entities.Lite<Customers.CustomerEntity>;
  name: string;
  duration: number;
  masterTemplate: Entities.Lite<StatementOfWorkTemplateEntity>;
  numberOfUsers: number;
  targetGroup: TextBlockEntity | null;
  areaOfApplication: TextBlockEntity | null;
  confidentiality: TextBlockEntity | null;
  services: Entities.MList<SOWServiceEmbedded>;
}

export module StatementOfWorkOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Delete");
}

export const StatementOfWorkTemplateEntity = new Type<StatementOfWorkTemplateEntity>("StatementOfWorkTemplate");
export interface StatementOfWorkTemplateEntity extends Entities.Entity {
  Type: "StatementOfWorkTemplate";
  name: string;
  template: Entities.Lite<Word.WordTemplateEntity>;
  targetGroup: TextBlockEntity | null;
  areaOfApplication: TextBlockEntity | null;
  confidentiality: TextBlockEntity | null;
  services: Entities.MList<ServiceTemplateEntity>;
}

export module StatementOfWorkTemplateOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkTemplateEntity> = registerSymbol("Operation", "StatementOfWorkTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkTemplateEntity> = registerSymbol("Operation", "StatementOfWorkTemplateOperation.Delete");
}

export const TextBlockEntity = new Type<TextBlockEntity>("TextBlock");
export interface TextBlockEntity extends Entities.Entity {
  Type: "TextBlock";
  name: string;
  parent: Entities.Lite<Entities.Entity>;
  property: Entities.Lite<Basics.PropertyRouteEntity>;
  text: string;
}

export module TextBlockOperation {
  export const Save : Operations.ExecuteSymbol<TextBlockEntity> = registerSymbol("Operation", "TextBlockOperation.Save");
  export const Delete : Operations.DeleteSymbol<TextBlockEntity> = registerSymbol("Operation", "TextBlockOperation.Delete");
}

