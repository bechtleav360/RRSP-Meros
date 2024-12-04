//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Orders from '../../Meros.Project/Orders/Meros.Project.Orders'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Word from '../../../Framework/Extensions/Signum.Word/Signum.Word'
import * as UserQueries from '../../../Framework/Extensions/Signum.UserQueries/Signum.UserQueries'
import * as WorkLogs from '../Meros.WorkLogs'


export const AccountingEmbedded: Type<AccountingEmbedded> = new Type<AccountingEmbedded>("AccountingEmbedded");
export interface AccountingEmbedded extends Entities.EmbeddedEntity {
  Type: "AccountingEmbedded";
  delimitationDocumentUserQuery: Entities.Lite<UserQueries.UserQueryEntity> | null;
}

export const BillingDocumentEntity: Type<BillingDocumentEntity> = new Type<BillingDocumentEntity>("BillingDocument");
export interface BillingDocumentEntity extends Entities.Entity {
  Type: "BillingDocument";
  creationDate: string /*DateTime*/;
  order: Entities.Lite<Orders.OrderProjectEntity>;
  legacyId: string /*Guid*/ | null;
  startTime: string /*DateOnly*/;
  endTime: string /*DateOnly*/;
  signatureDate: string /*DateOnly*/ | null;
  generatedOn: string /*DateTime*/ | null;
  signatureRequestedOn: string /*DateTime*/ | null;
  signedOn: string /*DateTime*/ | null;
  sentToAccountingOn: string /*DateTime*/ | null;
  generatedFiles: Entities.MList<BillingDocumentFileEntity>;
  signedFiles: Entities.MList<Files.FilePathEmbedded>;
  state: BillingDocumentState;
}

export const BillingDocumentFileEntity: Type<BillingDocumentFileEntity> = new Type<BillingDocumentFileEntity>("BillingDocumentFile");
export interface BillingDocumentFileEntity extends Entities.Entity {
  Type: "BillingDocumentFile";
  billingDocument: Entities.Lite<BillingDocumentEntity>;
  orderPosition: Entities.Lite<Orders.OrderPositionEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  file: Files.FilePathEmbedded | null;
}

export namespace BillingDocumentFileType {
  export const BillingDocument : Files.FileTypeSymbol = registerSymbol("FileType", "BillingDocumentFileType.BillingDocument");
  export const BillingDocumentWeak : Files.FileTypeSymbol = registerSymbol("FileType", "BillingDocumentFileType.BillingDocumentWeak");
}

export namespace BillingDocumentMessage {
  export const GenerateAndCombinePDFs: MessageKey = new MessageKey("BillingDocumentMessage", "GenerateAndCombinePDFs");
}

export namespace BillingDocumentOperation {
  export const CreateBillingDocument : Operations.ConstructSymbol_FromMany<BillingDocumentEntity, WorkLogs.WorkLogEntity> = registerSymbol("Operation", "BillingDocumentOperation.CreateBillingDocument");
  export const Save : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Save");
  export const Generate : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Generate");
  export const Rollback : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Rollback");
  export const RequestSignature : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.RequestSignature");
  export const Sign : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Sign");
  export const SendToAccounting : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.SendToAccounting");
  export const Delete : Operations.DeleteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Delete");
}

export const BillingDocumentState: EnumType<BillingDocumentState> = new EnumType<BillingDocumentState>("BillingDocumentState");
export type BillingDocumentState =
  "Draft" |
  "Generated" |
  "SignatureRequested" |
  "Signed" |
  "SentToAccounting";

export const DelimitationDocumentEntity: Type<DelimitationDocumentEntity> = new Type<DelimitationDocumentEntity>("DelimitationDocument");
export interface DelimitationDocumentEntity extends Entities.Entity {
  Type: "DelimitationDocument";
  generatedOn: string /*DateTime*/ | null;
  createdBy: Entities.Lite<Authorization.UserEntity>;
  month: string /*DateOnly*/;
  state: DelimitationDocumentState;
  excelAttachment: Files.FilePathEmbedded | null;
}

export namespace DelimitationDocumentFileType {
  export const DelimitationDocument : Files.FileTypeSymbol = registerSymbol("FileType", "DelimitationDocumentFileType.DelimitationDocument");
}

export namespace DelimitationDocumentMessage {
  export const SomeWorkLogsAreNotBillable: MessageKey = new MessageKey("DelimitationDocumentMessage", "SomeWorkLogsAreNotBillable");
  export const ThereIsNotAnyBillableWorkLogToGenerateDelimitationLines: MessageKey = new MessageKey("DelimitationDocumentMessage", "ThereIsNotAnyBillableWorkLogToGenerateDelimitationLines");
  export const SomeBillableWorkLogsAreAlreadyConnectedToADelimitationDocument: MessageKey = new MessageKey("DelimitationDocumentMessage", "SomeBillableWorkLogsAreAlreadyConnectedToADelimitationDocument");
  export const DelimitationUserQueryIsNotDefinedInApplicationConfiguration: MessageKey = new MessageKey("DelimitationDocumentMessage", "DelimitationUserQueryIsNotDefinedInApplicationConfiguration");
  export const BillableWorkLogMonth: MessageKey = new MessageKey("DelimitationDocumentMessage", "BillableWorkLogMonth");
  export const AddBillableWorkLogs: MessageKey = new MessageKey("DelimitationDocumentMessage", "AddBillableWorkLogs");
  export const RemoveBillableWorkLogs: MessageKey = new MessageKey("DelimitationDocumentMessage", "RemoveBillableWorkLogs");
}

export namespace DelimitationDocumentOperation {
  export const CreateDelimitaionDocument : Operations.ConstructSymbol_FromMany<DelimitationDocumentEntity, WorkLogs.WorkLogEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.CreateDelimitaionDocument");
  export const Save : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Save");
  export const Generate : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Generate");
  export const Send : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Send");
  export const Rollback : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Rollback");
  export const Delete : Operations.DeleteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Delete");
}

export const DelimitationDocumentState: EnumType<DelimitationDocumentState> = new EnumType<DelimitationDocumentState>("DelimitationDocumentState");
export type DelimitationDocumentState =
  "Draft" |
  "Generated" |
  "Sent";

export const DelimitationLineEntity: Type<DelimitationLineEntity> = new Type<DelimitationLineEntity>("DelimitationLine");
export interface DelimitationLineEntity extends Entities.Entity {
  Type: "DelimitationLine";
  delimitationDocument: Entities.Lite<DelimitationDocumentEntity>;
  orderPosition: Entities.Lite<Orders.OrderPositionEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  sumHours: number;
  state: DelimitationLineState;
}

export namespace DelimitationLineOperation {
  export const Save : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Save");
  export const Send : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Send");
  export const Rollback : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Rollback");
  export const Resolve : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Resolve");
  export const Delete : Operations.DeleteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Delete");
}

export const DelimitationLineState: EnumType<DelimitationLineState> = new EnumType<DelimitationLineState>("DelimitationLineState");
export type DelimitationLineState =
  "Draft" |
  "Sent" |
  "Resolved";

export namespace DelimitationMessage {
  export const RealTimeSumHours: MessageKey = new MessageKey("DelimitationMessage", "RealTimeSumHours");
}

export const OrderDocumentMixin: Type<OrderDocumentMixin> = new Type<OrderDocumentMixin>("OrderDocumentMixin");
export interface OrderDocumentMixin extends Entities.MixinEntity {
  Type: "OrderDocumentMixin";
  wordTemplate: Entities.Lite<Word.WordTemplateEntity> | null;
}

export const OrderTemplateMixin: Type<OrderTemplateMixin> = new Type<OrderTemplateMixin>("OrderTemplateMixin");
export interface OrderTemplateMixin extends Entities.MixinEntity {
  Type: "OrderTemplateMixin";
  accountingKeyword: string | null;
  colorForBilling: string | null;
}

export const ResourceLedgerEntity: Type<ResourceLedgerEntity> = new Type<ResourceLedgerEntity>("ResourceLedger");
export interface ResourceLedgerEntity extends Entities.Entity {
  Type: "ResourceLedger";
  date: string /*DateOnly*/;
  billingDocument: Entities.Lite<BillingDocumentEntity> | null;
  orderPosition: Entities.Lite<Orders.OrderPositionEntity>;
  user: Entities.Lite<Authorization.UserEntity> | null;
  targetResource: Entities.Lite<Entities.Entity> | null;
  state: ResourceLedgerState;
  totalHours: number;
}

export const ResourceLedgerMoveHourModel: Type<ResourceLedgerMoveHourModel> = new Type<ResourceLedgerMoveHourModel>("ResourceLedgerMoveHourModel");
export interface ResourceLedgerMoveHourModel extends Entities.ModelEntity {
  Type: "ResourceLedgerMoveHourModel";
  targetResource: Entities.Entity;
  hour: number;
  sourceResourceLedger: ResourceLedgerEntity;
}

export namespace ResourceLedgerOperation {
  export const CreateResourceLedgerFromBillingDocument : Operations.ConstructSymbol_From<ResourceLedgerEntity, BillingDocumentEntity> = registerSymbol("Operation", "ResourceLedgerOperation.CreateResourceLedgerFromBillingDocument");
  export const Save : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Save");
  export const Send : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Send");
  export const Rollback : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Rollback");
  export const MoveHours : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.MoveHours");
  export const Delete : Operations.DeleteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Delete");
}

export const ResourceLedgerState: EnumType<ResourceLedgerState> = new EnumType<ResourceLedgerState>("ResourceLedgerState");
export type ResourceLedgerState =
  "Draft" |
  "Sent";

export const SpecialResourceEntity: Type<SpecialResourceEntity> = new Type<SpecialResourceEntity>("SpecialResource");
export interface SpecialResourceEntity extends Entities.Entity {
  Type: "SpecialResource";
  accountName: string;
  resourceNumber: number;
}

export namespace SpecialResourceOperation {
  export const Save : Operations.ExecuteSymbol<SpecialResourceEntity> = registerSymbol("Operation", "SpecialResourceOperation.Save");
  export const Delete : Operations.DeleteSymbol<SpecialResourceEntity> = registerSymbol("Operation", "SpecialResourceOperation.Delete");
}

