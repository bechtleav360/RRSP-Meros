import { MessageKey, Type, EnumType } from '../../../Framework/Signum/React/Reflection';
import * as Entities from '../../../Framework/Signum/React/Signum.Entities';
import * as Operations from '../../../Framework/Signum/React/Signum.Operations';
import * as Project from '../Meros.Project';
import * as Customers from '../Customers/Meros.Project.Customers';
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files';
export declare const ExternalBillableConceptEntity: Type<ExternalBillableConceptEntity>;
export interface ExternalBillableConceptEntity extends Entities.Entity {
    Type: "ExternalBillableConcept";
    creationDate: string;
    orderPosition: Entities.Lite<OrderPositionEntity>;
    totalHours: number;
    startDate: string | null;
    endDate: string | null;
    resource: string | null;
    billedOn: string | null;
    attachment: Files.FilePathEmbedded | null;
}
export declare namespace ExternalBillableConceptFileType {
    const Attachment: Files.FileTypeSymbol;
}
export declare namespace ExternalBillableConceptOperation {
    const Save: Operations.ExecuteSymbol<ExternalBillableConceptEntity>;
    const Delete: Operations.DeleteSymbol<ExternalBillableConceptEntity>;
}
export declare namespace OrderAttachmentFileType {
    const Attachment: Files.FileTypeSymbol;
}
export declare const OrderBudgetModel: Type<OrderBudgetModel>;
export interface OrderBudgetModel extends Entities.ModelEntity {
    Type: "OrderBudgetModel";
    consumedCost: number | null;
    billedCost: number | null;
    maxCost: number | null;
}
export declare namespace OrderFileType {
    const Attachment: Files.FileTypeSymbol;
}
export declare namespace OrderMessage {
    const BilledCost: MessageKey;
    const BilledTime: MessageKey;
    const ConsumedCost: MessageKey;
    const ConsumedTime: MessageKey;
    const ConsumedPercentage: MessageKey;
    const BillableTime: MessageKey;
    const Cost: MessageKey;
    const IsComplex: MessageKey;
    const AtLeastOneDefaultTimeCategoryIsNeeded: MessageKey;
    const TheOrder0IsNotActiveYet: MessageKey;
    const Customer0HasNoNameForBilling: MessageKey;
    const PricePerDay: MessageKey;
    const Difference: MessageKey;
    const RemainingTime: MessageKey;
    const RemainingCost: MessageKey;
    const LastBillableWorkLog: MessageKey;
    const ThisWill0AllTheOrderPositionsFromThisOrderContinue: MessageKey;
    const OrderPosition0DoesNotAllowToBookOverTheTimeLimitContact1: MessageKey;
    const Order0DoesNotAllowToBookOverTheCostLimitContact1: MessageKey;
    const ExternalConsumedTime: MessageKey;
    const TotalPrice: MessageKey;
    const MaxTime: MessageKey;
    const TotalPriceIsCalculatedBasedOn0: MessageKey;
    const ExternalBilledTime: MessageKey;
    const InternalConsumedTime: MessageKey;
    const InternalBilledTime: MessageKey;
    const BudgetOverview: MessageKey;
    const CalculatedMaxCost: MessageKey;
    const TheOrder0HasNoDefaultTimeCategory: MessageKey;
    const ProductiveTime: MessageKey;
    const Date0IsNotInValidBookableDuration1: MessageKey;
}
export declare const OrderPositionBudgetModel: Type<OrderPositionBudgetModel>;
export interface OrderPositionBudgetModel extends Entities.ModelEntity {
    Type: "OrderPositionBudgetModel";
    externalConsumedTime: number;
    externalBilledTime: number;
    internalConsumedTime: number;
    internalBilledTime: number;
    totalMaxTime: number | null;
}
export declare const OrderPositionEntity: Type<OrderPositionEntity>;
export interface OrderPositionEntity extends Entities.Entity {
    Type: "OrderPosition";
    creationDate: string;
    projects: Entities.MList<Entities.Lite<Project.ProjectEntity>>;
    role: string;
    orderReference: string;
    legacyId: string | null;
    order: Entities.Lite<OrderProjectEntity>;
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
    bookableFrom: string | null;
    bookableTo: string | null;
}
export declare namespace OrderPositionOperation {
    const Save: Operations.ExecuteSymbol<OrderPositionEntity>;
    const Delete: Operations.DeleteSymbol<OrderPositionEntity>;
    const Reactivate: Operations.ExecuteSymbol<OrderPositionEntity>;
    const Close: Operations.ExecuteSymbol<OrderPositionEntity>;
}
export declare const OrderPositionState: EnumType<OrderPositionState>;
export type OrderPositionState = "Active" | "Closed";
export declare const OrderPositionType: EnumType<OrderPositionType>;
export type OrderPositionType = "Billable" | "Productive" | "NotBillable" | "Presale";
export declare const OrderProjectEntity: Type<OrderProjectEntity>;
export interface OrderProjectEntity extends Entities.Entity {
    Type: "OrderProject";
    creationDate: string;
    state: OrderState;
    navisionOrderNumber: string | null;
    projects: Entities.MList<Entities.Lite<Project.ProjectEntity>>;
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
export declare namespace OrderProjectOperation {
    const Create: Operations.ConstructSymbol_Simple<OrderProjectEntity>;
    const Save: Operations.ExecuteSymbol<OrderProjectEntity>;
    const Activate: Operations.ExecuteSymbol<OrderProjectEntity>;
    const Reactivate: Operations.ExecuteSymbol<OrderProjectEntity>;
    const BackToDraft: Operations.ExecuteSymbol<OrderProjectEntity>;
    const Close: Operations.ExecuteSymbol<OrderProjectEntity>;
    const SetOrderPositionResponsible: Operations.ExecuteSymbol<OrderProjectEntity>;
    const Delete: Operations.DeleteSymbol<OrderProjectEntity>;
}
export declare const OrderState: EnumType<OrderState>;
export type OrderState = "Draft" | "Active" | "Closed";
export declare const OrderTimeCategoryEntity: Type<OrderTimeCategoryEntity>;
export interface OrderTimeCategoryEntity extends Entities.Entity {
    Type: "OrderTimeCategory";
    name: string;
    isDefault: boolean;
    order: Entities.Lite<OrderProjectEntity>;
}
//# sourceMappingURL=Meros.Project.Orders.d.ts.map