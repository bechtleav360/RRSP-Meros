import { MessageKey, Type, EnumType } from '../../Framework/Signum/React/Reflection';
import * as Entities from '../../Framework/Signum/React/Signum.Entities';
import * as Operations from '../../Framework/Signum/React/Signum.Operations';
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import * as Project from '../Meros.Project/Meros.Project';
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files';
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler';
import * as Processes from '../../Framework/Extensions/Signum.Processes/Signum.Processes';
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts';
export declare const AccessType: EnumType<AccessType>;
export type AccessType = "LoginInformation" | "SSO" | "ActivationKey" | "PhysicalDevice" | "EmailOrToken" | "API" | "CertificateOrToken";
export declare namespace ContractAlert {
    const ContractCreated: Alerts.AlertTypeSymbol;
    const ContractDeactivated: Alerts.AlertTypeSymbol;
    const ContractReactivated: Alerts.AlertTypeSymbol;
    const ContractAboutToExpire: Alerts.AlertTypeSymbol;
    const ContractAboutToRenew: Alerts.AlertTypeSymbol;
    const ContractExpired: Alerts.AlertTypeSymbol;
    const ContractManuallyRenewed: Alerts.AlertTypeSymbol;
    const ContractAutomaticallyRenewed: Alerts.AlertTypeSymbol;
    const RemovedUserFromContract: Alerts.AlertTypeSymbol;
}
export declare namespace ContractAlertMessage {
}
export declare const ContractEntity: Type<ContractEntity>;
export interface ContractEntity extends Entities.Entity {
    Type: "Contract";
    contractname: string;
    issuer: Entities.Lite<ProductIssuerEntity>;
    contractPartner: Entities.Lite<ProductIssuerEntity>;
    orderDate: string;
    startDate: string;
    purchaseDateEqualsStartDate: boolean;
    contractType: ContractType;
    renewType: RenewType;
    paymentType: PaymentType | null;
    paymentInterval: number | null;
    terminationPeriod: number;
    personInCharge: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
    projects: Entities.MList<Entities.Lite<Project.ProjectEntity>>;
    sum: number;
    invoiceURL: string | null;
    notificationOnStatusChange: boolean;
    status: ContractStatus;
    documents: Entities.MList<Files.FilePathEmbedded>;
    products: Entities.MList<ContractProductEntity>;
    optionalData: OptionalProductDataEmbedded;
}
export declare namespace ContractFileType {
    const ContractAttachmentFileType: Files.FileTypeSymbol;
}
export declare namespace ContractMessage {
    const PersonInCharge: MessageKey;
    const ExpirationDate: MessageKey;
}
export declare namespace ContractOperation {
    const Save: Operations.ExecuteSymbol<ContractEntity>;
    const Deactivate: Operations.ExecuteSymbol<ContractEntity>;
    const Reactivate: Operations.ExecuteSymbol<ContractEntity>;
    const MarkAsAboutToExpire: Operations.ExecuteSymbol<ContractEntity>;
    const MarkAsExpired: Operations.ExecuteSymbol<ContractEntity>;
    const AutomaticRenew: Operations.ExecuteSymbol<ContractEntity>;
    const ManualRenew: Operations.ExecuteSymbol<ContractEntity>;
    const Delete: Operations.DeleteSymbol<ContractEntity>;
}
export declare namespace ContractProcessAlgorithm {
    const ExpireOrRenewContract: Processes.ProcessAlgorithmSymbol;
}
export declare const ContractProductEntity: Type<ContractProductEntity>;
export interface ContractProductEntity extends Entities.Entity {
    Type: "ContractProduct";
    contract: Entities.Lite<ContractEntity>;
    productName: string;
    productType: ProductType;
    productVersion: ProductVersion | null;
    accessType: AccessType | null;
    quantityOfProducts: number;
    totalAmount: number;
    productActivations: Entities.MList<Entities.Lite<ProductActivationEntity>>;
    physicalPlace: ProductPhysicalPlaceEmbedded | null;
}
export declare namespace ContractProductOperation {
    const Save: Operations.ExecuteSymbol<ContractProductEntity>;
    const Delete: Operations.DeleteSymbol<ContractProductEntity>;
}
export declare const ContractStatus: EnumType<ContractStatus>;
export type ContractStatus = "Active" | "AboutToExpire" | "Expired" | "Deactivated";
export declare namespace ContractTask {
    const ExpireOrRenewContract: Scheduler.SimpleTaskSymbol;
}
export declare const ContractType: EnumType<ContractType>;
export type ContractType = "Subscription" | "VolumeLicensing" | "OneTimePurchase" | "PayPerUse" | "PerpetualLicense" | "PerpetualLicenseWithMaintenance";
export declare const ContractUseCaseEntity: Type<ContractUseCaseEntity>;
export interface ContractUseCaseEntity extends Entities.Entity {
    Type: "ContractUseCase";
    designation: string;
}
export declare namespace ContractUseCaseOperation {
    const Save: Operations.ExecuteSymbol<ContractUseCaseEntity>;
    const Delete: Operations.DeleteSymbol<ContractUseCaseEntity>;
}
export declare const OptionalProductDataEmbedded: Type<OptionalProductDataEmbedded>;
export interface OptionalProductDataEmbedded extends Entities.EmbeddedEntity {
    Type: "OptionalProductDataEmbedded";
    accountAdmin: string | null;
    accountPassword: string | null;
    useCase: Entities.Lite<ContractUseCaseEntity> | null;
    requirement: string | null;
    justification: string | null;
    link: string | null;
    description: string | null;
    comment: string | null;
    informationOnOrderingProcess: string | null;
    cancellationProcessDescription: string | null;
}
export declare const PaymentType: EnumType<PaymentType>;
export type PaymentType = "Monthly" | "SixMonths" | "TwelveMonths";
export declare const ProductActivationEntity: Type<ProductActivationEntity>;
export interface ProductActivationEntity extends Entities.Entity {
    Type: "ProductActivation";
    key: string;
    personInCharge: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}
export declare namespace ProductActivationOperation {
    const Save: Operations.ExecuteSymbol<ProductActivationEntity>;
    const Delete: Operations.DeleteSymbol<ProductActivationEntity>;
}
export declare const ProductIssuerEntity: Type<ProductIssuerEntity>;
export interface ProductIssuerEntity extends Entities.Entity {
    Type: "ProductIssuer";
    name: string;
    email: string | null;
    telefonnumber: string | null;
    address: string | null;
    website: string | null;
}
export declare namespace ProductIssuerOperation {
    const Save: Operations.ExecuteSymbol<ProductIssuerEntity>;
    const Delete: Operations.DeleteSymbol<ProductIssuerEntity>;
}
export declare const ProductPhysicalPlaceEmbedded: Type<ProductPhysicalPlaceEmbedded>;
export interface ProductPhysicalPlaceEmbedded extends Entities.EmbeddedEntity {
    Type: "ProductPhysicalPlaceEmbedded";
    street: string | null;
    postalCode: string | null;
    houseNumber: string | null;
    place: string | null;
    description: string | null;
}
export declare const ProductType: EnumType<ProductType>;
export type ProductType = "SoftwareDigitalProduct" | "Publication";
export declare const ProductVersion: EnumType<ProductVersion>;
export type ProductVersion = "Physical" | "Digital" | "PhysicalAndDigital";
export declare const RenewType: EnumType<RenewType>;
export type RenewType = "AutomaticRenew" | "ManualRenew";
