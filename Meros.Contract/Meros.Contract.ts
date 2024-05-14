//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Project from '../Meros.Project/Meros.Project'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'
import * as Processes from '../../Framework/Extensions/Signum.Processes/Signum.Processes'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'


export const AccessType = new EnumType<AccessType>("AccessType");
export type AccessType =
  "LoginInformation" |
  "SSO" |
  "ActivationKey" |
  "PhysicalDevice" |
  "EmailOrToken" |
  "API" |
  "CertificateOrToken";

export module ContractAlert {
  export const ContractCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractCreated");
  export const ContractDeactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractDeactivated");
  export const ContractReactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractReactivated");
  export const ContractAboutToExpire : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractAboutToExpire");
  export const ContractAboutToRenew : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractAboutToRenew");
  export const ContractExpired : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractExpired");
  export const ContractManuallyRenewed : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractManuallyRenewed");
  export const ContractAutomaticallyRenewed : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractAutomaticallyRenewed");
  export const RemovedUserFromContract : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.RemovedUserFromContract");
}

export module ContractAlertMessage {
}

export const ContractEntity = new Type<ContractEntity>("Contract");
export interface ContractEntity extends Entities.Entity {
  Type: "Contract";
  contractname: string;
  issuer: Entities.Lite<ProductIssuerEntity>;
  contractPartner: Entities.Lite<ProductIssuerEntity>;
  orderDate: string /*DateOnly*/;
  startDate: string /*DateOnly*/;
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

export module ContractFileType {
  export const ContractAttachmentFileType : Files.FileTypeSymbol = registerSymbol("FileType", "ContractFileType.ContractAttachmentFileType");
}

export module ContractMessage {
  export const PersonInCharge = new MessageKey("ContractMessage", "PersonInCharge");
  export const ExpirationDate = new MessageKey("ContractMessage", "ExpirationDate");
}

export module ContractOperation {
  export const Save : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Save");
  export const Deactivate : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Deactivate");
  export const Reactivate : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Reactivate");
  export const MarkAsAboutToExpire : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.MarkAsAboutToExpire");
  export const MarkAsExpired : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.MarkAsExpired");
  export const AutomaticRenew : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.AutomaticRenew");
  export const ManualRenew : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.ManualRenew");
  export const Delete : Operations.DeleteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Delete");
}

export module ContractProcessAlgorithm {
  export const ExpireOrRenewContract : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "ContractProcessAlgorithm.ExpireOrRenewContract");
}

export const ContractProductEntity = new Type<ContractProductEntity>("ContractProduct");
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

export module ContractProductOperation {
  export const Save : Operations.ExecuteSymbol<ContractProductEntity> = registerSymbol("Operation", "ContractProductOperation.Save");
  export const Delete : Operations.DeleteSymbol<ContractProductEntity> = registerSymbol("Operation", "ContractProductOperation.Delete");
}

export const ContractStatus = new EnumType<ContractStatus>("ContractStatus");
export type ContractStatus =
  "Active" |
  "AboutToExpire" |
  "Expired" |
  "Deactivated";

export module ContractTask {
  export const ExpireOrRenewContract : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "ContractTask.ExpireOrRenewContract");
}

export const ContractType = new EnumType<ContractType>("ContractType");
export type ContractType =
  "Subscription" |
  "VolumeLicensing" |
  "OneTimePurchase" |
  "PayPerUse" |
  "PerpetualLicense" |
  "PerpetualLicenseWithMaintenance";

export const ContractUseCaseEntity = new Type<ContractUseCaseEntity>("ContractUseCase");
export interface ContractUseCaseEntity extends Entities.Entity {
  Type: "ContractUseCase";
  designation: string;
}

export module ContractUseCaseOperation {
  export const Save : Operations.ExecuteSymbol<ContractUseCaseEntity> = registerSymbol("Operation", "ContractUseCaseOperation.Save");
  export const Delete : Operations.DeleteSymbol<ContractUseCaseEntity> = registerSymbol("Operation", "ContractUseCaseOperation.Delete");
}

export const OptionalProductDataEmbedded = new Type<OptionalProductDataEmbedded>("OptionalProductDataEmbedded");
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

export const PaymentType = new EnumType<PaymentType>("PaymentType");
export type PaymentType =
  "Monthly" |
  "SixMonths" |
  "TwelveMonths";

export const ProductActivationEntity = new Type<ProductActivationEntity>("ProductActivation");
export interface ProductActivationEntity extends Entities.Entity {
  Type: "ProductActivation";
  key: string;
  personInCharge: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export module ProductActivationOperation {
  export const Save : Operations.ExecuteSymbol<ProductActivationEntity> = registerSymbol("Operation", "ProductActivationOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProductActivationEntity> = registerSymbol("Operation", "ProductActivationOperation.Delete");
}

export const ProductIssuerEntity = new Type<ProductIssuerEntity>("ProductIssuer");
export interface ProductIssuerEntity extends Entities.Entity {
  Type: "ProductIssuer";
  name: string;
  email: string | null;
  telefonnumber: string | null;
  address: string | null;
  website: string | null;
}

export module ProductIssuerOperation {
  export const Save : Operations.ExecuteSymbol<ProductIssuerEntity> = registerSymbol("Operation", "ProductIssuerOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProductIssuerEntity> = registerSymbol("Operation", "ProductIssuerOperation.Delete");
}

export const ProductPhysicalPlaceEmbedded = new Type<ProductPhysicalPlaceEmbedded>("ProductPhysicalPlaceEmbedded");
export interface ProductPhysicalPlaceEmbedded extends Entities.EmbeddedEntity {
  Type: "ProductPhysicalPlaceEmbedded";
  street: string | null;
  postalCode: string | null;
  houseNumber: string | null;
  place: string | null;
  description: string | null;
}

export const ProductType = new EnumType<ProductType>("ProductType");
export type ProductType =
  "SoftwareDigitalProduct" |
  "Publication";

export const ProductVersion = new EnumType<ProductVersion>("ProductVersion");
export type ProductVersion =
  "Physical" |
  "Digital" |
  "PhysicalAndDigital";

export const RenewType = new EnumType<RenewType>("RenewType");
export type RenewType =
  "AutomaticRenew" |
  "ManualRenew";

