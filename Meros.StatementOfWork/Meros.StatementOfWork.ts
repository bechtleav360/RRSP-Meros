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
  template: Entities.Lite<StatementOfWorkTemplateEntity>;
  numberOfUsers: number;
  targetGroup: TextBlockEntity | null;
  areaOfApplication: TextBlockEntity | null;
  confidentiality: TextBlockEntity | null;
  services: Entities.MList<StatementOfWorkServiceEmbedded>;
}

export module StatementOfWorkMessage {
  export const CloneOf0 = new MessageKey("StatementOfWorkMessage", "CloneOf0");
  export const ThisServiceTemplateIsUsed = new MessageKey("StatementOfWorkMessage", "ThisServiceTemplateIsUsed");
  export const ThisTemplateIsUsed = new MessageKey("StatementOfWorkMessage", "ThisTemplateIsUsed");
  export const CloneAndEdit = new MessageKey("StatementOfWorkMessage", "CloneAndEdit");
  export const NewStatementOfWorkName = new MessageKey("StatementOfWorkMessage", "NewStatementOfWorkName");
  export const ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere = new MessageKey("StatementOfWorkMessage", "ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere");
}

export module StatementOfWorkOperation {
  export const NewStatementOfWorkFromTemplate : Operations.ConstructSymbol_From<StatementOfWorkEntity, StatementOfWorkTemplateEntity> = registerSymbol("Operation", "StatementOfWorkOperation.NewStatementOfWorkFromTemplate");
  export const Clone : Operations.ConstructSymbol_From<StatementOfWorkEntity, StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Clone");
  export const Save : Operations.ExecuteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkEntity> = registerSymbol("Operation", "StatementOfWorkOperation.Delete");
}

export const StatementOfWorkServiceEmbedded = new Type<StatementOfWorkServiceEmbedded>("StatementOfWorkServiceEmbedded");
export interface StatementOfWorkServiceEmbedded extends Entities.EmbeddedEntity {
  Type: "StatementOfWorkServiceEmbedded";
  serviceTemplate: Entities.Lite<StatementOfWorkServiceTemplateEntity>;
  initialSituation: TextBlockEntity | null;
  scopeOfService: TextBlockEntity | null;
  boundary: TextBlockEntity | null;
  contribute: TextBlockEntity | null;
  dependencies: TextBlockEntity | null;
  assumptions: TextBlockEntity | null;
  price: number;
  numberOfUsers: number;
}

export const StatementOfWorkServiceTemplateEntity = new Type<StatementOfWorkServiceTemplateEntity>("StatementOfWorkServiceTemplate");
export interface StatementOfWorkServiceTemplateEntity extends Entities.Entity {
  Type: "StatementOfWorkServiceTemplate";
  name: string;
  parent: Entities.Lite<StatementOfWorkTemplateEntity>;
  order: number;
  initialSituation: TextBlockEntity | null;
  scopeOfService: TextBlockEntity | null;
  boundary: TextBlockEntity | null;
  contribute: TextBlockEntity | null;
  dependencies: TextBlockEntity | null;
  assumptions: TextBlockEntity | null;
  price: number;
}

export module StatementOfWorkServiceTemplateOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkServiceTemplateEntity> = registerSymbol("Operation", "StatementOfWorkServiceTemplateOperation.Delete");
}

export const StatementOfWorkTemplateEntity = new Type<StatementOfWorkTemplateEntity>("StatementOfWorkTemplate");
export interface StatementOfWorkTemplateEntity extends Entities.Entity {
  Type: "StatementOfWorkTemplate";
  name: string;
  wordTemplate: Entities.Lite<Word.WordTemplateEntity>;
  targetGroup: TextBlockEntity | null;
  areaOfApplication: TextBlockEntity | null;
  confidentiality: TextBlockEntity | null;
  services: Entities.MList<StatementOfWorkServiceTemplateEntity>;
}

export module StatementOfWorkTemplateOperation {
  export const Save : Operations.ExecuteSymbol<StatementOfWorkTemplateEntity> = registerSymbol("Operation", "StatementOfWorkTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<StatementOfWorkTemplateEntity> = registerSymbol("Operation", "StatementOfWorkTemplateOperation.Delete");
}

export const TextBlockEntity = new Type<TextBlockEntity>("TextBlock");
export interface TextBlockEntity extends Entities.Entity {
  Type: "TextBlock";
  name: string;
  parent: Entities.Lite<Entities.Entity> | null;
  property: Basics.PropertyRouteEntity;
  text: string;
}

