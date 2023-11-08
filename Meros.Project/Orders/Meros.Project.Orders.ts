//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Customers from '../Customers/Meros.Project.Customers'
import * as Project from '../Meros.Project'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'


export const ExternalBillableConceptEntity = new Type<ExternalBillableConceptEntity>("ExternalBillableConcept");
export interface ExternalBillableConceptEntity extends Entities.Entity {
  Type: "ExternalBillableConcept";
  creationDate: string /*DateTime*/;
  orderPosition: Entities.Lite<OrderPositionEntity>;
  totalHours: number;
  startDate: string /*DateOnly*/ | null;
  endDate: string /*DateOnly*/ | null;
  resource: string | null;
  billedOn: string /*DateOnly*/ | null;
  attachment: Files.FilePathEmbedded | null;
}

export module ExternalBillableConceptFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "ExternalBillableConceptFileType.Attachment");
}

export module ExternalBillableConceptOperation {
  export const Save : Operations.ExecuteSymbol<ExternalBillableConceptEntity> = registerSymbol("Operation", "ExternalBillableConceptOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExternalBillableConceptEntity> = registerSymbol("Operation", "ExternalBillableConceptOperation.Delete");
}

export module OrderAttachmentFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "OrderAttachmentFileType.Attachment");
}

export const OrderBudgetModel = new Type<OrderBudgetModel>("OrderBudgetModel");
export interface OrderBudgetModel extends Entities.ModelEntity {
  Type: "OrderBudgetModel";
  consumedCost: number | null;
  billedCost: number | null;
  maxCost: number | null;
}

export const OrderEntity = new Type<OrderEntity>("Order");
export interface OrderEntity extends Entities.Entity {
  Type: "Order";
  creationDate: string /*DateTime*/;
  state: OrderState;
  navisionOrderNumber: string | null;
  orderDesignation: string | null;
  signatureEmailReceiver: Entities.Lite<Authorization.UserEntity> | null;
  overrideAccountingEmailReceiver: Entities.Lite<Authorization.UserEntity> | null;
  customer: Entities.Lite<Customers.CustomerEntity>;
  timeCategories: Entities.MList<OrderTimeCategoryEntity>;
  avoidBookingOverLimit: boolean;
  maxCost: number | null;
  attachments: Entities.MList<Files.FilePathEmbedded>;
}

export module OrderFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "OrderFileType.Attachment");
}

export module OrderMessage {
  export const BilledCost = new MessageKey("OrderMessage", "BilledCost");
  export const BilledTime = new MessageKey("OrderMessage", "BilledTime");
  export const ConsumedCost = new MessageKey("OrderMessage", "ConsumedCost");
  export const ConsumedTime = new MessageKey("OrderMessage", "ConsumedTime");
  export const ConsumedPercentage = new MessageKey("OrderMessage", "ConsumedPercentage");
  export const BillableTime = new MessageKey("OrderMessage", "BillableTime");
  export const Cost = new MessageKey("OrderMessage", "Cost");
  export const IsComplex = new MessageKey("OrderMessage", "IsComplex");
  export const AtLeastOneDefaultTimeCategoryIsNeeded = new MessageKey("OrderMessage", "AtLeastOneDefaultTimeCategoryIsNeeded");
  export const TheOrder0IsNotActiveYet = new MessageKey("OrderMessage", "TheOrder0IsNotActiveYet");
  export const Customer0HasNoNameForBilling = new MessageKey("OrderMessage", "Customer0HasNoNameForBilling");
  export const PricePerDay = new MessageKey("OrderMessage", "PricePerDay");
  export const Difference = new MessageKey("OrderMessage", "Difference");
  export const RemainingTime = new MessageKey("OrderMessage", "RemainingTime");
  export const RemainingCost = new MessageKey("OrderMessage", "RemainingCost");
  export const LastBillableWorkLog = new MessageKey("OrderMessage", "LastBillableWorkLog");
  export const ThisWill0AllTheOrderPositionsFromThisOrderContinue = new MessageKey("OrderMessage", "ThisWill0AllTheOrderPositionsFromThisOrderContinue");
  export const OrderPosition0DoesNotAllowToBookOverTheTimeLimitContact1 = new MessageKey("OrderMessage", "OrderPosition0DoesNotAllowToBookOverTheTimeLimitContact1");
  export const Order0DoesNotAllowToBookOverTheCostLimitContact1 = new MessageKey("OrderMessage", "Order0DoesNotAllowToBookOverTheCostLimitContact1");
  export const ExternalConsumedTime = new MessageKey("OrderMessage", "ExternalConsumedTime");
  export const TotalPrice = new MessageKey("OrderMessage", "TotalPrice");
  export const MaxTime = new MessageKey("OrderMessage", "MaxTime");
  export const TotalPriceIsCalculatedBasedOn0 = new MessageKey("OrderMessage", "TotalPriceIsCalculatedBasedOn0");
  export const ExternalBilledTime = new MessageKey("OrderMessage", "ExternalBilledTime");
  export const InternalConsumedTime = new MessageKey("OrderMessage", "InternalConsumedTime");
  export const InternalBilledTime = new MessageKey("OrderMessage", "InternalBilledTime");
  export const BudgetOverview = new MessageKey("OrderMessage", "BudgetOverview");
  export const CalculatedMaxCost = new MessageKey("OrderMessage", "CalculatedMaxCost");
  export const TheOrder0HasNoDefaultTimeCategory = new MessageKey("OrderMessage", "TheOrder0HasNoDefaultTimeCategory");
  export const ProductiveTime = new MessageKey("OrderMessage", "ProductiveTime");
  export const Date0IsNotInValidBookableDuration1 = new MessageKey("OrderMessage", "Date0IsNotInValidBookableDuration1");
}

export module OrderOperation {
  export const Create : Operations.ConstructSymbol_Simple<OrderEntity> = registerSymbol("Operation", "OrderOperation.Create");
  export const Save : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Save");
  export const Activate : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Activate");
  export const Reactivate : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Reactivate");
  export const BackToDraft : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.BackToDraft");
  export const Close : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Close");
  export const SetOrderPositionResponsible : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.SetOrderPositionResponsible");
  export const Delete : Operations.DeleteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Delete");
}

export const OrderPositionBudgetModel = new Type<OrderPositionBudgetModel>("OrderPositionBudgetModel");
export interface OrderPositionBudgetModel extends Entities.ModelEntity {
  Type: "OrderPositionBudgetModel";
  externalConsumedTime: number;
  externalBilledTime: number;
  internalConsumedTime: number;
  internalBilledTime: number;
  totalMaxTime: number | null;
}

export const OrderPositionEntity = new Type<OrderPositionEntity>("OrderPosition");
export interface OrderPositionEntity extends Entities.Entity {
  Type: "OrderPosition";
  creationDate: string /*DateTime*/;
  projects: Entities.MList<Entities.Lite<Project.ProjectEntity>>;
  role: string;
  orderReference: string;
  legacyId: string /*Guid*/ | null;
  order: Entities.Lite<OrderEntity>;
  totalMaxTime: number | null;
  avoidBookingOverLimit: boolean;
  successor: Entities.Lite<OrderPositionEntity> | null;
  pricePerHour: number | null;
  totalPrice: number | null;
  remarks: string | null;
  state: OrderPositionState;
  type: OrderPositionType;
  isLegacy: boolean;
  responsible: Entities.Lite<Authorization.UserEntity> | null;
  bookableFrom: string /*DateOnly*/ | null;
  bookableTo: string /*DateOnly*/ | null;
}

export module OrderPositionOperation {
  export const Save : Operations.ExecuteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Save");
  export const Delete : Operations.DeleteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Delete");
  export const Reactivate : Operations.ExecuteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Reactivate");
  export const Close : Operations.ExecuteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Close");
}

export const OrderPositionState = new EnumType<OrderPositionState>("OrderPositionState");
export type OrderPositionState =
  "Active" |
  "Closed";

export const OrderPositionType = new EnumType<OrderPositionType>("OrderPositionType");
export type OrderPositionType =
  "Billable" |
  "Productive" |
  "NotBillable";

export const OrderState = new EnumType<OrderState>("OrderState");
export type OrderState =
  "Draft" |
  "Active" |
  "Closed";

export const OrderTimeCategoryEntity = new Type<OrderTimeCategoryEntity>("OrderTimeCategory");
export interface OrderTimeCategoryEntity extends Entities.Entity {
  Type: "OrderTimeCategory";
  name: string;
  isDefault: boolean;
  order: Entities.Lite<OrderEntity>;
}

