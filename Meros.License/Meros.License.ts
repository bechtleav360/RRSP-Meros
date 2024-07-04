//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Project from '../Meros.Project/Meros.Project'
import * as Scheduler from '../../Framework/Extensions/Signum.Scheduler/Signum.Scheduler'
import * as Processes from '../../Framework/Extensions/Signum.Processes/Signum.Processes'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'


export module LicenseAlert {
  export const LicenseCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseCreated");
  export const LicenseDeactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseDeactivated");
  export const LicenseReactivated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseReactivated");
  export const LicenseAboutToExpire : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseAboutToExpire");
  export const LicenseAboutToRenew : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseAboutToRenew");
  export const LicenseExpired : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseExpired");
  export const LicenseManuallyRenewed : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseManuallyRenewed");
  export const LicenseAutomaticallyRenewed : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.LicenseAutomaticallyRenewed");
  export const RemovedUserFromLicense : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "LicenseAlert.RemovedUserFromLicense");
}

export module LicenseAlertMessage {
  export const License0WasCreated: MessageKey = new MessageKey("LicenseAlertMessage", "License0WasCreated");
  export const License0WasDeactivated: MessageKey = new MessageKey("LicenseAlertMessage", "License0WasDeactivated");
  export const License0WasReactivated: MessageKey = new MessageKey("LicenseAlertMessage", "License0WasReactivated");
  export const License0WillExpireOn1: MessageKey = new MessageKey("LicenseAlertMessage", "License0WillExpireOn1");
  export const License0WillBeAutomaticallyRenewedOn1: MessageKey = new MessageKey("LicenseAlertMessage", "License0WillBeAutomaticallyRenewedOn1");
  export const License0HasExpiredOn1: MessageKey = new MessageKey("LicenseAlertMessage", "License0HasExpiredOn1");
  export const License0HasBeenManuallyRenewed: MessageKey = new MessageKey("LicenseAlertMessage", "License0HasBeenManuallyRenewed");
  export const License0HasBeeAutomaticallyRenewed: MessageKey = new MessageKey("LicenseAlertMessage", "License0HasBeeAutomaticallyRenewed");
  export const YouHaveBeenRemovedFromLicense0: MessageKey = new MessageKey("LicenseAlertMessage", "YouHaveBeenRemovedFromLicense0");
}

export const LicenseEntity: Type<LicenseEntity> = new Type<LicenseEntity>("License");
export interface LicenseEntity extends Entities.Entity {
  Type: "License";
  name: string;
  issuer: Entities.Lite<LicenseIssuerEntity>;
  orderDate: string /*DateOnly*/;
  expirationDate: string /*DateOnly*/ | null;
  renewInvoiceDate: string /*DateOnly*/ | null;
  personInCharge: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  products: Entities.MList<LicenseProductEntity>;
  renewType: LicenseRenewType;
  renewIn: number | null;
  licenseType: LicenseTypeEntity;
  investmentRequest: Files.FilePathEmbedded | null;
  licenseKeyFile: Files.FilePathEmbedded | null;
  licenseKeyValue: string | null;
  nextPaymentMode: Entities.Lite<PaymentModeEntity> | null;
  isPricePerUser: boolean;
  nextInvoicePrice: number | null;
  status: LicenseStatus;
  doNotNotify: boolean;
  optionalData: OptionalLicenseDataEmbedded;
}

export module LicenseFileType {
  export const LicenseInvestFileType : Files.FileTypeSymbol = registerSymbol("FileType", "LicenseFileType.LicenseInvestFileType");
  export const LicenseKeyFileType : Files.FileTypeSymbol = registerSymbol("FileType", "LicenseFileType.LicenseKeyFileType");
}

export const LicenseInvoiceEntity: Type<LicenseInvoiceEntity> = new Type<LicenseInvoiceEntity>("LicenseInvoice");
export interface LicenseInvoiceEntity extends Entities.Entity {
  Type: "LicenseInvoice";
  license: Entities.Lite<LicenseEntity>;
  invoiceDate: string /*DateOnly*/;
  paymentMode: Entities.Lite<PaymentModeEntity>;
  invoicePrice: number | null;
  status: LicenseInvoiceStatus;
}

export module LicenseInvoiceOperation {
  export const CreateInvoiceFromLicense : Operations.ConstructSymbol_From<LicenseInvoiceEntity, LicenseEntity> = registerSymbol("Operation", "LicenseInvoiceOperation.CreateInvoiceFromLicense");
  export const Save : Operations.ExecuteSymbol<LicenseInvoiceEntity> = registerSymbol("Operation", "LicenseInvoiceOperation.Save");
  export const Delete : Operations.DeleteSymbol<LicenseInvoiceEntity> = registerSymbol("Operation", "LicenseInvoiceOperation.Delete");
  export const Validate : Operations.ExecuteSymbol<LicenseInvoiceEntity> = registerSymbol("Operation", "LicenseInvoiceOperation.Validate");
  export const BackToDraft : Operations.ExecuteSymbol<LicenseInvoiceEntity> = registerSymbol("Operation", "LicenseInvoiceOperation.BackToDraft");
}

export const LicenseInvoiceStatus: EnumType<LicenseInvoiceStatus> = new EnumType<LicenseInvoiceStatus>("LicenseInvoiceStatus");
export type LicenseInvoiceStatus =
  "Validated" |
  "Draft";

export const LicenseIssuerEntity: Type<LicenseIssuerEntity> = new Type<LicenseIssuerEntity>("LicenseIssuer");
export interface LicenseIssuerEntity extends Entities.Entity {
  Type: "LicenseIssuer";
  name: string;
  email: string | null;
  telefonnumber: string | null;
  address: string | null;
  website: string | null;
}

export module LicenseIssuerOperation {
  export const Save : Operations.ExecuteSymbol<LicenseIssuerEntity> = registerSymbol("Operation", "LicenseIssuerOperation.Save");
  export const Delete : Operations.DeleteSymbol<LicenseIssuerEntity> = registerSymbol("Operation", "LicenseIssuerOperation.Delete");
}

export const LicensekeyForUserEmbedded: Type<LicensekeyForUserEmbedded> = new Type<LicensekeyForUserEmbedded>("LicensekeyForUserEmbedded");
export interface LicensekeyForUserEmbedded extends Entities.EmbeddedEntity {
  Type: "LicensekeyForUserEmbedded";
  user: Entities.Lite<Authorization.UserEntity>;
  licensekey: string;
}

export module LicenseMessage {
  export const CreateNewInvoice: MessageKey = new MessageKey("LicenseMessage", "CreateNewInvoice");
  export const DoYouWantToCreateANewInvoiceWithTheCurrentExpirationDateAsInvoiceDate: MessageKey = new MessageKey("LicenseMessage", "DoYouWantToCreateANewInvoiceWithTheCurrentExpirationDateAsInvoiceDate");
  export const Invoices: MessageKey = new MessageKey("LicenseMessage", "Invoices");
  export const Licensing: MessageKey = new MessageKey("LicenseMessage", "Licensing");
  export const ThereIsCurrentlyNoInvestmentRequestToShow: MessageKey = new MessageKey("LicenseMessage", "ThereIsCurrentlyNoInvestmentRequestToShow");
  export const PersonInCharge: MessageKey = new MessageKey("LicenseMessage", "PersonInCharge");
  export const InUsage: MessageKey = new MessageKey("LicenseMessage", "InUsage");
  export const YouMustUploadAKeyFileOrAKeyValue: MessageKey = new MessageKey("LicenseMessage", "YouMustUploadAKeyFileOrAKeyValue");
  export const TheLicenseTypeCanBeUsedByAllUsers: MessageKey = new MessageKey("LicenseMessage", "TheLicenseTypeCanBeUsedByAllUsers");
}

export module LicenseOperation {
  export const Save : Operations.ExecuteSymbol<LicenseEntity> = registerSymbol("Operation", "LicenseOperation.Save");
  export const Deactivate : Operations.ExecuteSymbol<LicenseEntity> = registerSymbol("Operation", "LicenseOperation.Deactivate");
  export const Reactivate : Operations.ExecuteSymbol<LicenseEntity> = registerSymbol("Operation", "LicenseOperation.Reactivate");
  export const MarkAsAboutToExpire : Operations.ExecuteSymbol<LicenseEntity> = registerSymbol("Operation", "LicenseOperation.MarkAsAboutToExpire");
  export const MarkAsExpired : Operations.ExecuteSymbol<LicenseEntity> = registerSymbol("Operation", "LicenseOperation.MarkAsExpired");
  export const AutomaticRenew : Operations.ExecuteSymbol<LicenseEntity> = registerSymbol("Operation", "LicenseOperation.AutomaticRenew");
  export const ManualRenew : Operations.ExecuteSymbol<LicenseEntity> = registerSymbol("Operation", "LicenseOperation.ManualRenew");
}

export module LicenseProcessAlgorithm {
  export const ExpireOrRenewLicenses : Processes.ProcessAlgorithmSymbol = registerSymbol("ProcessAlgorithm", "LicenseProcessAlgorithm.ExpireOrRenewLicenses");
}

export const LicenseProductEntity: Type<LicenseProductEntity> = new Type<LicenseProductEntity>("LicenseProduct");
export interface LicenseProductEntity extends Entities.Entity {
  Type: "LicenseProduct";
  license: Entities.Lite<LicenseEntity>;
  name: string;
  quantity: number;
  licensekeyForUsers: Entities.MList<LicensekeyForUserEmbedded>;
  projects: Entities.MList<Entities.Lite<Project.ProjectEntity>>;
  link: string | null;
}

export const LicenseRenewType: EnumType<LicenseRenewType> = new EnumType<LicenseRenewType>("LicenseRenewType");
export type LicenseRenewType =
  "LifetimeLicense" |
  "LifetimeWithLimitMaintenance" |
  "AutomaticRenew" |
  "ManualRenew";

export const LicenseStatus: EnumType<LicenseStatus> = new EnumType<LicenseStatus>("LicenseStatus");
export type LicenseStatus =
  "Active" |
  "AboutToExpire" |
  "Expired" |
  "Deactivated";

export module LicenseTask {
  export const ExpireOrRenewLicenses : Scheduler.SimpleTaskSymbol = registerSymbol("SimpleTask", "LicenseTask.ExpireOrRenewLicenses");
}

export const LicenseTypeEntity: Type<LicenseTypeEntity> = new Type<LicenseTypeEntity>("LicenseType");
export interface LicenseTypeEntity extends Entities.Entity {
  Type: "LicenseType";
  designation: string;
  hasMultipleKeys: boolean;
  isForAllUsers: boolean;
}

export module LicenseTypeOperation {
  export const Save : Operations.ExecuteSymbol<LicenseTypeEntity> = registerSymbol("Operation", "LicenseTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<LicenseTypeEntity> = registerSymbol("Operation", "LicenseTypeOperation.Delete");
}

export const LicenseUseCaseEntity: Type<LicenseUseCaseEntity> = new Type<LicenseUseCaseEntity>("LicenseUseCase");
export interface LicenseUseCaseEntity extends Entities.Entity {
  Type: "LicenseUseCase";
  designation: string;
}

export module LicenseUsecaseOperation {
  export const Save : Operations.ExecuteSymbol<LicenseUseCaseEntity> = registerSymbol("Operation", "LicenseUsecaseOperation.Save");
  export const Delete : Operations.DeleteSymbol<LicenseUseCaseEntity> = registerSymbol("Operation", "LicenseUsecaseOperation.Delete");
}

export const OptionalLicenseDataEmbedded: Type<OptionalLicenseDataEmbedded> = new Type<OptionalLicenseDataEmbedded>("OptionalLicenseDataEmbedded");
export interface OptionalLicenseDataEmbedded extends Entities.EmbeddedEntity {
  Type: "OptionalLicenseDataEmbedded";
  accountUser: string | null;
  accountPassword: string | null;
  link: string | null;
  justification: string | null;
  description: string | null;
  requirement: string | null;
  comment: string | null;
  useCase: Entities.Lite<LicenseUseCaseEntity> | null;
}

export const PaymentModeEntity: Type<PaymentModeEntity> = new Type<PaymentModeEntity>("PaymentMode");
export interface PaymentModeEntity extends Entities.Entity {
  Type: "PaymentMode";
  designation: string;
}

export module PaymentModeOperation {
  export const Save : Operations.ExecuteSymbol<PaymentModeEntity> = registerSymbol("Operation", "PaymentModeOperation.Save");
  export const Delete : Operations.DeleteSymbol<PaymentModeEntity> = registerSymbol("Operation", "PaymentModeOperation.Delete");
}

