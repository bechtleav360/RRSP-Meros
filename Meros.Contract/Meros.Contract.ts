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


export const AccessType: EnumType<AccessType> = new EnumType<AccessType>("AccessType");
export type AccessType =
  "LoginInformation" |
  "SSO" |
  "ActivationKey" |
  "PhysicalDevice" |
  "EmailOrToken" |
  "API" |
  "CertificateOrToken";

export namespace ContractAlert {
  export const ContractActivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractActivated");
  export const ContractDeactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractDeactivated");
  export const ContractReactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractReactivated");
  export const ContractAboutToExpire : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractAboutToExpire");
  export const ContractAboutToExpireSecondWarning : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractAboutToExpireSecondWarning");
  export const ContractExpired : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractExpired");
  export const ContractComingTermination : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractComingTermination");
  export const ContractManuallyRenewed : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractManuallyRenewed");
  export const ContractAutomaticallyRenewed : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractAutomaticallyRenewed");
  export const ContractRemoved : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "ContractAlert.ContractRemoved");
}

export namespace ContractAlertMessage {
  export const ContractTargetWasActivated: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetWasActivated");
  export const ContractTargetWasDeactivated: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetWasDeactivated");
  export const ContractTargetWasReactivated: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetWasReactivated");
  export const ContractTargetWillExpireOn0: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetWillExpireOn0");
  export const ContractTargetHasExpiredOn0: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetHasExpiredOn0");
  export const ContractTargetWillBeTerminated: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetWillBeTerminated");
  export const ContractTargetHasBeenManuallyRenewed: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetHasBeenManuallyRenewed");
  export const ContractTargetHasBeenAutomaticallyRenewed: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetHasBeenAutomaticallyRenewed");
  export const ContractTargetHasBeenDeletet: MessageKey = new MessageKey("ContractAlertMessage", "ContractTargetHasBeenDeletet");
}

export const ContractDocumentEntity: Type<ContractDocumentEntity> = new Type<ContractDocumentEntity>("ContractDocument");
export interface ContractDocumentEntity extends Entities.Entity {
  Type: "ContractDocument";
  contract: Entities.Lite<ContractEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  uploadDate: string /*DateTime*/;
  document: Files.FilePathEmbedded;
}

export namespace ContractDocumentOperation {
  export const Save : Operations.ExecuteSymbol<ContractDocumentEntity> = registerSymbol("Operation", "ContractDocumentOperation.Save");
  export const Delete : Operations.DeleteSymbol<ContractDocumentEntity> = registerSymbol("Operation", "ContractDocumentOperation.Delete");
}

export const ContractEntity: Type<ContractEntity> = new Type<ContractEntity>("Contract");
export interface ContractEntity extends Entities.Entity {
  Type: "Contract";
  contractname: string;
  issuer: Entities.Lite<ProductIssuerEntity> | null;
  contractPartner: Entities.Lite<ProductIssuerEntity> | null;
  orderDate: string /*DateOnly*/ | null;
  startDate: string /*DateOnly*/ | null;
  purchaseDateEqualsStartDate: boolean;
  issuerEqualsContractPartner: boolean;
  contractType: ContractType | null;
  renewType: RenewType | null;
  paymentMethod: PaymentMethodEntity | null;
  alternativePaymentMethod: string | null;
  paymentInterval: number | null;
  terminationPeriod: number | null;
  terminationPeriodUnit: TerminationPeriodUnit;
  runTime: number | null;
  personInCharge: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  projects: Entities.MList<Entities.Lite<Project.ProjectEntity>>;
  sum: number | null;
  invoiceURL: string | null;
  notificationOnStatusChange: boolean;
  notificationViaEmail: boolean;
  status: ContractStatus;
  documents: Entities.MList<ContractDocumentEntity>;
  products: Entities.MList<ContractProductEntity>;
  optionalData: OptionalProductDataEmbedded;
}

export namespace ContractFileType {
  export const ContractAttachmentFileType : Files.FileTypeSymbol = registerSymbol("FileType", "ContractFileType.ContractAttachmentFileType");
}

export namespace ContractMessage {
  export const PersonInCharge: MessageKey = new MessageKey("ContractMessage", "PersonInCharge");
  export const Users: MessageKey = new MessageKey("ContractMessage", "Users");
  export const ExpirationDate: MessageKey = new MessageKey("ContractMessage", "ExpirationDate");
  export const Data: MessageKey = new MessageKey("ContractMessage", "Data");
  export const OptionalData: MessageKey = new MessageKey("ContractMessage", "OptionalData");
  export const Documents: MessageKey = new MessageKey("ContractMessage", "Documents");
  export const ContractCantExpireBecauseThereIsNoPaymentInterval: MessageKey = new MessageKey("ContractMessage", "ContractCantExpireBecauseThereIsNoPaymentInterval");
  export const TheContractMustBeTerminatedBy0AtTheLatest: MessageKey = new MessageKey("ContractMessage", "TheContractMustBeTerminatedBy0AtTheLatest");
  export const ManualRenew: MessageKey = new MessageKey("ContractMessage", "ManualRenew");
  export const HaveYouChangedTheOrderDateAfterTheManualRenew: MessageKey = new MessageKey("ContractMessage", "HaveYouChangedTheOrderDateAfterTheManualRenew");
  export const UnexpectedExpirationDate0: MessageKey = new MessageKey("ContractMessage", "UnexpectedExpirationDate0");
  export const PleaseSaveFirstBeforeAccessing0: MessageKey = new MessageKey("ContractMessage", "PleaseSaveFirstBeforeAccessing0");
  export const ExpirationDate0IsOlderThanStartDate1: MessageKey = new MessageKey("ContractMessage", "ExpirationDate0IsOlderThanStartDate1");
  export const ExpirationDate0CannotBeInThePast: MessageKey = new MessageKey("ContractMessage", "ExpirationDate0CannotBeInThePast");
  export const ThereIsCurrentlyNoDocumentToShow: MessageKey = new MessageKey("ContractMessage", "ThereIsCurrentlyNoDocumentToShow");
  export const Contract0ForIssuer1: MessageKey = new MessageKey("ContractMessage", "Contract0ForIssuer1");
  export const LastUpdatedBy0: MessageKey = new MessageKey("ContractMessage", "LastUpdatedBy0");
  export const LastUpdateFrom: MessageKey = new MessageKey("ContractMessage", "LastUpdateFrom");
  export const UnexpectedContractInDraft0: MessageKey = new MessageKey("ContractMessage", "UnexpectedContractInDraft0");
  export const NoUsers: MessageKey = new MessageKey("ContractMessage", "NoUsers");
  export const SaveAsDraft: MessageKey = new MessageKey("ContractMessage", "SaveAsDraft");
}

export namespace ContractOperation {
  export const Create : Operations.ConstructSymbol_Simple<ContractEntity> = registerSymbol("Operation", "ContractOperation.Create");
  export const Save : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Save");
  export const Draft : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Draft");
  export const Activate : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Activate");
  export const Deactivate : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Deactivate");
  export const Reactivate : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Reactivate");
  export const MarkAsAboutToExpire : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.MarkAsAboutToExpire");
  export const MarkAsExpired : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.MarkAsExpired");
  export const AutomaticRenew : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.AutomaticRenew");
  export const ManualRenew : Operations.ExecuteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.ManualRenew");
  export const Delete : Operations.DeleteSymbol<ContractEntity> = registerSymbol("Operation", "ContractOperation.Delete");
  export const Duplicate : Operations.ConstructSymbol_From<ContractEntity, ContractEntity> = registerSymbol("Operation", "ContractOperation.Duplicate");
}

export namespace ContractProcessAlgorithm {
  export const ContractStatusReminder : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "ContractProcessAlgorithm.ContractStatusReminder");
  export const ContractAutomaticRenew : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "ContractProcessAlgorithm.ContractAutomaticRenew");
}

export const ContractProductEntity: Type<ContractProductEntity> = new Type<ContractProductEntity>("ContractProduct");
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

export namespace ContractProductMessage {
  export const Users: MessageKey = new MessageKey("ContractProductMessage", "Users");
  export const Data: MessageKey = new MessageKey("ContractProductMessage", "Data");
  export const ProductActivation: MessageKey = new MessageKey("ContractProductMessage", "ProductActivation");
}

export namespace ContractProductOperation {
  export const Save : Operations.ExecuteSymbol<ContractProductEntity> = registerSymbol("Operation", "ContractProductOperation.Save");
  export const Delete : Operations.DeleteSymbol<ContractProductEntity> = registerSymbol("Operation", "ContractProductOperation.Delete");
}

export const ContractStatus: EnumType<ContractStatus> = new EnumType<ContractStatus>("ContractStatus");
export type ContractStatus =
  "Active" |
  "AboutToExpire" |
  "Expired" |
  "Deactivated" |
  "Draft";

export namespace ContractTask {
  export const ContractStatusReminder : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "ContractTask.ContractStatusReminder");
  export const ContractAutomaticRenew : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "ContractTask.ContractAutomaticRenew");
}

export const ContractType: EnumType<ContractType> = new EnumType<ContractType>("ContractType");
export type ContractType =
  "Subscription" |
  "VolumeLicensing" |
  "OneTimePurchase" |
  "PayPerUse" |
  "PerpetualLicense" |
  "PerpetualLicenseWithMaintenance";

export const ContractUseCaseEntity: Type<ContractUseCaseEntity> = new Type<ContractUseCaseEntity>("ContractUseCase");
export interface ContractUseCaseEntity extends Entities.Entity {
  Type: "ContractUseCase";
  designation: string;
}

export namespace ContractUseCaseOperation {
  export const Save : Operations.ExecuteSymbol<ContractUseCaseEntity> = registerSymbol("Operation", "ContractUseCaseOperation.Save");
  export const Delete : Operations.DeleteSymbol<ContractUseCaseEntity> = registerSymbol("Operation", "ContractUseCaseOperation.Delete");
}

export const Currency: EnumType<Currency> = new EnumType<Currency>("Currency");
export type Currency =
  "EUR" |
  "USD";

export const OptionalProductDataEmbedded: Type<OptionalProductDataEmbedded> = new Type<OptionalProductDataEmbedded>("OptionalProductDataEmbedded");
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

export const PaymentMethodEntity: Type<PaymentMethodEntity> = new Type<PaymentMethodEntity>("PaymentMethod");
export interface PaymentMethodEntity extends Entities.Entity {
  Type: "PaymentMethod";
  designation: string;
}

export namespace PaymentMethodOperation {
  export const Save : Operations.ExecuteSymbol<PaymentMethodEntity> = registerSymbol("Operation", "PaymentMethodOperation.Save");
  export const Delete : Operations.DeleteSymbol<PaymentMethodEntity> = registerSymbol("Operation", "PaymentMethodOperation.Delete");
}

export const ProductActivationEntity: Type<ProductActivationEntity> = new Type<ProductActivationEntity>("ProductActivation");
export interface ProductActivationEntity extends Entities.Entity {
  Type: "ProductActivation";
  key: string | null;
  users: Entities.MList<Entities.Lite<Authorization.UserEntity>> | null;
  product: Entities.Lite<ContractProductEntity>;
}

export namespace ProductActivationOperation {
  export const Save : Operations.ExecuteSymbol<ProductActivationEntity> = registerSymbol("Operation", "ProductActivationOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProductActivationEntity> = registerSymbol("Operation", "ProductActivationOperation.Delete");
}

export const ProductIssuerEntity: Type<ProductIssuerEntity> = new Type<ProductIssuerEntity>("ProductIssuer");
export interface ProductIssuerEntity extends Entities.Entity {
  Type: "ProductIssuer";
  name: string;
  email: string | null;
  telefonnumber: string | null;
  address: string | null;
  website: string | null;
  currency: Currency;
}

export namespace ProductIssuerOperation {
  export const Save : Operations.ExecuteSymbol<ProductIssuerEntity> = registerSymbol("Operation", "ProductIssuerOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProductIssuerEntity> = registerSymbol("Operation", "ProductIssuerOperation.Delete");
}

export const ProductPhysicalPlaceEmbedded: Type<ProductPhysicalPlaceEmbedded> = new Type<ProductPhysicalPlaceEmbedded>("ProductPhysicalPlaceEmbedded");
export interface ProductPhysicalPlaceEmbedded extends Entities.EmbeddedEntity {
  Type: "ProductPhysicalPlaceEmbedded";
  street: string | null;
  postalCode: string | null;
  houseNumber: string | null;
  place: string | null;
  description: string | null;
  users: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export const ProductType: EnumType<ProductType> = new EnumType<ProductType>("ProductType");
export type ProductType =
  "SoftwareDigitalProduct" |
  "Publication";

export const ProductVersion: EnumType<ProductVersion> = new EnumType<ProductVersion>("ProductVersion");
export type ProductVersion =
  "Physical" |
  "Digital" |
  "PhysicalAndDigital";

export const RenewType: EnumType<RenewType> = new EnumType<RenewType>("RenewType");
export type RenewType =
  "AutomaticRenew" |
  "ManualRenew";

export const TerminationPeriodUnit: EnumType<TerminationPeriodUnit> = new EnumType<TerminationPeriodUnit>("TerminationPeriodUnit");
export type TerminationPeriodUnit =
  "Day" |
  "Week" |
  "Month" |
  "Year";

