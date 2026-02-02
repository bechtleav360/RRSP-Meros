//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project'
import * as Customers from '../Customers/Meros.Project.Customers'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'


export const BillingTypeEntity: Type<BillingTypeEntity> = new Type<BillingTypeEntity>("BillingType");
export interface BillingTypeEntity extends Entities.Entity {
  Type: "BillingType";
  name: string;
  type: OrderPositionType;
}

export namespace BillingTypeOperation {
  export const Save : Operations.ExecuteSymbol<BillingTypeEntity> = registerSymbol("Operation", "BillingTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<BillingTypeEntity> = registerSymbol("Operation", "BillingTypeOperation.Delete");
}

export const DomainRoleBillingMixin: Type<DomainRoleBillingMixin> = new Type<DomainRoleBillingMixin>("DomainRoleBillingMixin");
export interface DomainRoleBillingMixin extends Entities.MixinEntity {
  Type: "DomainRoleBillingMixin";
  billing: Project.AccessLevel;
}

export const ExternalBillableConceptEntity: Type<ExternalBillableConceptEntity> = new Type<ExternalBillableConceptEntity>("ExternalBillableConcept");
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

export namespace ExternalBillableConceptFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "ExternalBillableConceptFileType.Attachment");
}

export namespace ExternalBillableConceptOperation {
  export const Save : Operations.ExecuteSymbol<ExternalBillableConceptEntity> = registerSymbol("Operation", "ExternalBillableConceptOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExternalBillableConceptEntity> = registerSymbol("Operation", "ExternalBillableConceptOperation.Delete");
}

export namespace OrderAttachmentFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "OrderAttachmentFileType.Attachment");
}

export const OrderBudgetModel: Type<OrderBudgetModel> = new Type<OrderBudgetModel>("OrderBudgetModel");
export interface OrderBudgetModel extends Entities.ModelEntity {
  Type: "OrderBudgetModel";
  consumedCost: number | null;
  billedCost: number | null;
  maxCost: number | null;
}

export namespace OrderFileType {
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "OrderFileType.Attachment");
}

export namespace OrderMessage {
  export const BilledCost: MessageKey = new MessageKey("OrderMessage", "BilledCost");
  export const BilledTime: MessageKey = new MessageKey("OrderMessage", "BilledTime");
  export const ConsumedCost: MessageKey = new MessageKey("OrderMessage", "ConsumedCost");
  export const ConsumedTime: MessageKey = new MessageKey("OrderMessage", "ConsumedTime");
  export const ConsumedPercentage: MessageKey = new MessageKey("OrderMessage", "ConsumedPercentage");
  export const BillableTime: MessageKey = new MessageKey("OrderMessage", "BillableTime");
  export const Cost: MessageKey = new MessageKey("OrderMessage", "Cost");
  export const IsComplex: MessageKey = new MessageKey("OrderMessage", "IsComplex");
  export const AtLeastOneDefaultTimeCategoryIsNeeded: MessageKey = new MessageKey("OrderMessage", "AtLeastOneDefaultTimeCategoryIsNeeded");
  export const TheOrder0IsNotActiveYet: MessageKey = new MessageKey("OrderMessage", "TheOrder0IsNotActiveYet");
  export const Customer0HasNoNameForBilling: MessageKey = new MessageKey("OrderMessage", "Customer0HasNoNameForBilling");
  export const PricePerDay: MessageKey = new MessageKey("OrderMessage", "PricePerDay");
  export const Difference: MessageKey = new MessageKey("OrderMessage", "Difference");
  export const RemainingTime: MessageKey = new MessageKey("OrderMessage", "RemainingTime");
  export const RemainingCost: MessageKey = new MessageKey("OrderMessage", "RemainingCost");
  export const LastBillableWorkLog: MessageKey = new MessageKey("OrderMessage", "LastBillableWorkLog");
  export const ThisWill0AllTheOrderPositionsFromThisOrderContinue: MessageKey = new MessageKey("OrderMessage", "ThisWill0AllTheOrderPositionsFromThisOrderContinue");
  export const OrderPosition0DoesNotAllowToBookOverTheTimeLimitContact1: MessageKey = new MessageKey("OrderMessage", "OrderPosition0DoesNotAllowToBookOverTheTimeLimitContact1");
  export const Order0DoesNotAllowToBookOverTheCostLimitContact1: MessageKey = new MessageKey("OrderMessage", "Order0DoesNotAllowToBookOverTheCostLimitContact1");
  export const ExternalConsumedTime: MessageKey = new MessageKey("OrderMessage", "ExternalConsumedTime");
  export const TotalPrice: MessageKey = new MessageKey("OrderMessage", "TotalPrice");
  export const MaxTime: MessageKey = new MessageKey("OrderMessage", "MaxTime");
  export const TotalPriceIsCalculatedBasedOn0: MessageKey = new MessageKey("OrderMessage", "TotalPriceIsCalculatedBasedOn0");
  export const ExternalBilledTime: MessageKey = new MessageKey("OrderMessage", "ExternalBilledTime");
  export const InternalConsumedTime: MessageKey = new MessageKey("OrderMessage", "InternalConsumedTime");
  export const InternalBilledTime: MessageKey = new MessageKey("OrderMessage", "InternalBilledTime");
  export const BudgetOverview: MessageKey = new MessageKey("OrderMessage", "BudgetOverview");
  export const CalculatedMaxCost: MessageKey = new MessageKey("OrderMessage", "CalculatedMaxCost");
  export const TheOrder0HasNoDefaultTimeCategory: MessageKey = new MessageKey("OrderMessage", "TheOrder0HasNoDefaultTimeCategory");
  export const MicroMacroTime: MessageKey = new MessageKey("OrderMessage", "MicroMacroTime");
  export const Date0IsNotInValidBookableDuration1: MessageKey = new MessageKey("OrderMessage", "Date0IsNotInValidBookableDuration1");
  export const IBOFTime: MessageKey = new MessageKey("OrderMessage", "IBOFTime");
  export const IfNotSetTheGlobalDefaultAccountingReceiverInApplicationConfigurationWillBeUsed: MessageKey = new MessageKey("OrderMessage", "IfNotSetTheGlobalDefaultAccountingReceiverInApplicationConfigurationWillBeUsed");
  export const IsInternal: MessageKey = new MessageKey("OrderMessage", "IsInternal");
  export const BillingUsers: MessageKey = new MessageKey("OrderMessage", "BillingUsers");
}

export const OrderPositionBudgetModel: Type<OrderPositionBudgetModel> = new Type<OrderPositionBudgetModel>("OrderPositionBudgetModel");
export interface OrderPositionBudgetModel extends Entities.ModelEntity {
  Type: "OrderPositionBudgetModel";
  externalConsumedTime: number;
  externalBilledTime: number;
  internalConsumedTime: number;
  internalBilledTime: number;
  totalMaxTime: number | null;
}

export const OrderPositionEntity: Type<OrderPositionEntity> = new Type<OrderPositionEntity>("OrderPosition");
export interface OrderPositionEntity extends Entities.Entity {
  Type: "OrderPosition";
  creationDate: string /*DateTime*/;
  role: string;
  orderReference: string;
  legacyId: string /*Guid*/ | null;
  order: Entities.Lite<OrderProjectEntity>;
  totalMaxTime: number | null;
  avoidBookingOverLimit: boolean;
  successor: Entities.Lite<OrderPositionEntity> | null;
  pricePerHour: number | null;
  totalPrice: number | null;
  remarks: string | null;
  state: OrderPositionState;
  type: BillingTypeEntity;
  isLegacy: boolean;
  responsible: Entities.Lite<Authorization.UserEntity> | null;
  bookableFrom: string /*DateOnly*/ | null;
  bookableTo: string /*DateOnly*/ | null;
}

export namespace OrderPositionOperation {
  export const Save : Operations.ExecuteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Save");
  export const Delete : Operations.DeleteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Delete");
  export const Reactivate : Operations.ExecuteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Reactivate");
  export const Close : Operations.ExecuteSymbol<OrderPositionEntity> = registerSymbol("Operation", "OrderPositionOperation.Close");
}

export const OrderPositionState: EnumType<OrderPositionState> = new EnumType<OrderPositionState>("OrderPositionState");
export type OrderPositionState =
  "Active" |
  "Closed";

export const OrderPositionType: EnumType<OrderPositionType> = new EnumType<OrderPositionType>("OrderPositionType");
export type OrderPositionType =
  "Billable" |
  "IBOF" |
  "MicroMacro" |
  "NotBillable" |
  "Presale";

export const OrderProjectEntity: Type<OrderProjectEntity> = new Type<OrderProjectEntity>("OrderProject");
export interface OrderProjectEntity extends Entities.Entity {
  Type: "OrderProject";
  creationDate: string /*DateTime*/;
  state: OrderState;
  navisionOrderNumber: string | null;
  domains: Entities.MList<Entities.Lite<Project.IDomainEntity>>;
  orderDesignation: string | null;
  signatureEmailReceiver: Entities.Lite<Authorization.UserEntity> | null;
  overrideAccountingEmailReceiver: Entities.Lite<Authorization.UserEntity> | null;
  customer: Entities.Lite<Customers.CustomerEntity>;
  timeCategories: Entities.MList<OrderTimeCategoryEntity>;
  avoidBookingOverLimit: boolean;
  isInternal: boolean;
  maxCost: number | null;
  attachments: Entities.MList<Files.FilePathEmbedded>;
}

export namespace OrderProjectOperation {
  export const Create : Operations.ConstructSymbol_Simple<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.Create");
  export const Save : Operations.ExecuteSymbol<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.Save");
  export const Activate : Operations.ExecuteSymbol<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.Activate");
  export const Reactivate : Operations.ExecuteSymbol<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.Reactivate");
  export const BackToDraft : Operations.ExecuteSymbol<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.BackToDraft");
  export const Close : Operations.ExecuteSymbol<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.Close");
  export const SetOrderPositionResponsible : Operations.ExecuteSymbol<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.SetOrderPositionResponsible");
  export const Delete : Operations.DeleteSymbol<OrderProjectEntity> = registerSymbol("Operation", "OrderProjectOperation.Delete");
}

export const OrderState: EnumType<OrderState> = new EnumType<OrderState>("OrderState");
export type OrderState =
  "Draft" |
  "Active" |
  "Closed";

export const OrderTimeCategoryEntity: Type<OrderTimeCategoryEntity> = new Type<OrderTimeCategoryEntity>("OrderTimeCategory");
export interface OrderTimeCategoryEntity extends Entities.Entity {
  Type: "OrderTimeCategory";
  name: string;
  isDefault: boolean;
  order: Entities.Lite<OrderProjectEntity>;
}

