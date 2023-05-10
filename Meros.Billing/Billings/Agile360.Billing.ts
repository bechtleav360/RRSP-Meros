//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Working from '../Working/Agile360.Working'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'


export const BannedWordListEntity = new Type<BannedWordListEntity>("BannedWordList");
export interface BannedWordListEntity extends Entities.Entity {
  Type: "BannedWordList";
  listName: string;
  bannedWords: string;
  includeAllUserNames: boolean;
  exeptTheWords: string | null;
}

export module BannedWordListOperation {
  export const Save : Operations.ExecuteSymbol<BannedWordListEntity> = registerSymbol("Operation", "BannedWordListOperation.Save");
  export const Delete : Operations.DeleteSymbol<BannedWordListEntity> = registerSymbol("Operation", "BannedWordListOperation.Delete");
}

export const BillableBehaviour = new EnumType<BillableBehaviour>("BillableBehaviour");
export type BillableBehaviour =
  "NotWorkable" |
  "Workable";

export const BillableDayModel = new Type<BillableDayModel>("BillableDayModel");
export interface BillableDayModel extends Entities.ModelEntity {
  Type: "BillableDayModel";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  orders: Entities.MList<Entities.Lite<OrderEntity>>;
}

export const BillableDayRequestModel = new Type<BillableDayRequestModel>("BillableDayRequestModel");
export interface BillableDayRequestModel extends Entities.ModelEntity {
  Type: "BillableDayRequestModel";
  date: string /*DateOnly*/;
  user: Entities.Lite<Authorization.UserEntity>;
  order: Entities.Lite<OrderEntity> | null;
}

export const BillableUserGroupEntity = new Type<BillableUserGroupEntity>("BillableUserGroup");
export interface BillableUserGroupEntity extends Entities.Entity {
  Type: "BillableUserGroup";
  name: string;
  users: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export module BillableUserGroupOperation {
  export const Save : Operations.ExecuteSymbol<BillableUserGroupEntity> = registerSymbol("Operation", "BillableUserGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<BillableUserGroupEntity> = registerSymbol("Operation", "BillableUserGroupOperation.Delete");
}

export const BillingDocumentEntity = new Type<BillingDocumentEntity>("BillingDocument");
export interface BillingDocumentEntity extends Entities.Entity {
  Type: "BillingDocument";
  creationDate: string /*DateTime*/;
  order: Entities.Lite<OrderEntity>;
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

export const BillingDocumentFileEntity = new Type<BillingDocumentFileEntity>("BillingDocumentFile");
export interface BillingDocumentFileEntity extends Entities.Entity {
  Type: "BillingDocumentFile";
  billingDocument: Entities.Lite<BillingDocumentEntity>;
  orderPosition: Entities.Lite<OrderPositionEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  file: Files.FilePathEmbedded | null;
}

export module BillingDocumentFileType {
  export const BillingDocument : Files.FileTypeSymbol = registerSymbol("FileType", "BillingDocumentFileType.BillingDocument");
  export const BillingDocumentWeak : Files.FileTypeSymbol = registerSymbol("FileType", "BillingDocumentFileType.BillingDocumentWeak");
}

export module BillingDocumentMessage {
  export const GenerateAndCombinePDFs = new MessageKey("BillingDocumentMessage", "GenerateAndCombinePDFs");
}

export module BillingDocumentOperation {
  export const CreateBillingDocument : Operations.ConstructSymbol_FromMany<BillingDocumentEntity, Working.WorkLogEntity> = registerSymbol("Operation", "BillingDocumentOperation.CreateBillingDocument");
  export const Save : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Save");
  export const Generate : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Generate");
  export const Rollback : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Rollback");
  export const RequestSignature : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.RequestSignature");
  export const Sign : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Sign");
  export const SendToAccounting : Operations.ExecuteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.SendToAccounting");
  export const Delete : Operations.DeleteSymbol<BillingDocumentEntity> = registerSymbol("Operation", "BillingDocumentOperation.Delete");
}

export const BillingDocumentState = new EnumType<BillingDocumentState>("BillingDocumentState");
export type BillingDocumentState =
  "Draft" |
  "Generated" |
  "SignatureRequested" |
  "Signed" |
  "SentToAccounting";

export const BillingRuleEntity = new Type<BillingRuleEntity>("BillingRule");
export interface BillingRuleEntity extends Entities.Entity {
  Type: "BillingRule";
  billingScript: Entities.Lite<BillingScriptEntity>;
  order: number;
  ifUserGroup: Entities.Lite<BillableUserGroupEntity> | null;
  ifLabels: Entities.MList<Entities.Lite<Working.LabelEntity>>;
  ifTask: Entities.Lite<Working.TaskEntity> | null;
  thenBehaviour: BillableBehaviour;
  thenOrderPosition: Entities.Lite<OrderPositionEntity> | null;
}

export const BillingRuleEvalEmbedded = new Type<BillingRuleEvalEmbedded>("BillingRuleEvalEmbedded");
export interface BillingRuleEvalEmbedded extends Entities.EmbeddedEntity {
  Type: "BillingRuleEvalEmbedded";
  user: Entities.Lite<Authorization.UserEntity>;
  task: Entities.Lite<Working.TaskEntity>;
}

export const BillingRuleEvalModel = new Type<BillingRuleEvalModel>("BillingRuleEvalModel");
export interface BillingRuleEvalModel extends Entities.ModelEntity {
  Type: "BillingRuleEvalModel";
  test: BillingRuleEvalEmbedded | null;
}

export module BillingRuleMessage {
  export const Conditions = new MessageKey("BillingRuleMessage", "Conditions");
  export const AllTheNotNullConditionsShouldBeSatisfiedByAWorkLogAND = new MessageKey("BillingRuleMessage", "AllTheNotNullConditionsShouldBeSatisfiedByAWorkLogAND");
  export const Result = new MessageKey("BillingRuleMessage", "Result");
  export const Candidates = new MessageKey("BillingRuleMessage", "Candidates");
  export const ApplicableToOnlyConditions = new MessageKey("BillingRuleMessage", "ApplicableToOnlyConditions");
  export const ApplicableToConditionsAndPriority = new MessageKey("BillingRuleMessage", "ApplicableToConditionsAndPriority");
  export const SaveChangesFirst = new MessageKey("BillingRuleMessage", "SaveChangesFirst");
  export const NoRuleFound = new MessageKey("BillingRuleMessage", "NoRuleFound");
}

export const BillingScriptEntity = new Type<BillingScriptEntity>("BillingScript");
export interface BillingScriptEntity extends Entities.Entity {
  Type: "BillingScript";
  project: Entities.Lite<Working.ProjectEntity>;
  billingRules: Entities.MList<BillingRuleEntity>;
}

export module BillingScriptMessage {
  export const LabelDoesNotMatch = new MessageKey("BillingScriptMessage", "LabelDoesNotMatch");
  export const UserGroupDoesNotMatch = new MessageKey("BillingScriptMessage", "UserGroupDoesNotMatch");
  export const TaskDoesNotMatch = new MessageKey("BillingScriptMessage", "TaskDoesNotMatch");
  export const InheritedLabels = new MessageKey("BillingScriptMessage", "InheritedLabels");
  export const TaskAncestors = new MessageKey("BillingScriptMessage", "TaskAncestors");
  export const BelongingUserGroups = new MessageKey("BillingScriptMessage", "BelongingUserGroups");
  export const TableMode = new MessageKey("BillingScriptMessage", "TableMode");
  export const ScriptMode = new MessageKey("BillingScriptMessage", "ScriptMode");
  export const FindCandidateWorklogs = new MessageKey("BillingScriptMessage", "FindCandidateWorklogs");
  export const Matches = new MessageKey("BillingScriptMessage", "Matches");
  export const MatchesBecauseOfAncestor = new MessageKey("BillingScriptMessage", "MatchesBecauseOfAncestor");
  export const DoesNotMatch = new MessageKey("BillingScriptMessage", "DoesNotMatch");
  export const _0Matches = new MessageKey("BillingScriptMessage", "_0Matches");
  export const _0MatchesBecauseOfAncestor = new MessageKey("BillingScriptMessage", "_0MatchesBecauseOfAncestor");
  export const _0DoesNotMatch = new MessageKey("BillingScriptMessage", "_0DoesNotMatch");
  export const ThisRuleIsNotReachableBecauseAPreviousRuleIsAlwaysTrue = new MessageKey("BillingScriptMessage", "ThisRuleIsNotReachableBecauseAPreviousRuleIsAlwaysTrue");
}

export module BillingScriptOperation {
  export const Save : Operations.ExecuteSymbol<BillingScriptEntity> = registerSymbol("Operation", "BillingScriptOperation.Save");
}

export const CustomerEntity = new Type<CustomerEntity>("Customer");
export interface CustomerEntity extends Entities.Entity {
  Type: "Customer";
  internalName: string;
  nameForBilling: string | null;
  fromSystemHouse: string | null;
  groups: Entities.MList<CustomerGroupEntity>;
  bannedWordsInComments: Entities.Lite<BannedWordListEntity> | null;
}

export const CustomerGroupEntity = new Type<CustomerGroupEntity>("CustomerGroup");
export interface CustomerGroupEntity extends Entities.Entity {
  Type: "CustomerGroup";
  name: string;
  isDummy: boolean;
}

export module CustomerGroupOperation {
  export const Save : Operations.ExecuteSymbol<CustomerGroupEntity> = registerSymbol("Operation", "CustomerGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<CustomerGroupEntity> = registerSymbol("Operation", "CustomerGroupOperation.Delete");
}

export module CustomerOperation {
  export const Save : Operations.ExecuteSymbol<CustomerEntity> = registerSymbol("Operation", "CustomerOperation.Save");
  export const Delete : Operations.DeleteSymbol<CustomerEntity> = registerSymbol("Operation", "CustomerOperation.Delete");
  export const DeleteWithAlternative : Operations.DeleteSymbol<CustomerEntity> = registerSymbol("Operation", "CustomerOperation.DeleteWithAlternative");
}

export const CustomerProjectEntity = new Type<CustomerProjectEntity>("CustomerProject");
export interface CustomerProjectEntity extends Entities.Entity {
  Type: "CustomerProject";
  customer: Entities.Lite<CustomerEntity>;
  project: Entities.Lite<Working.ProjectEntity>;
}

export const DelimitationDocumentEntity = new Type<DelimitationDocumentEntity>("DelimitationDocument");
export interface DelimitationDocumentEntity extends Entities.Entity {
  Type: "DelimitationDocument";
  generatedOn: string /*DateTime*/ | null;
  createdBy: Entities.Lite<Authorization.UserEntity>;
  month: string /*DateOnly*/;
  state: DelimitationDocumentState;
  excelAttachment: Files.FilePathEmbedded | null;
}

export module DelimitationDocumentFileType {
  export const DelimitationDocument : Files.FileTypeSymbol = registerSymbol("FileType", "DelimitationDocumentFileType.DelimitationDocument");
}

export module DelimitationDocumentMessage {
  export const SomeWorkLogsAreNotBillable = new MessageKey("DelimitationDocumentMessage", "SomeWorkLogsAreNotBillable");
  export const ThereIsNotAnyBillableWorkLogToGenerateDelimitationLines = new MessageKey("DelimitationDocumentMessage", "ThereIsNotAnyBillableWorkLogToGenerateDelimitationLines");
  export const SomeBillableWorkLogsAreAlreadyConnectedToADelimitationDocument = new MessageKey("DelimitationDocumentMessage", "SomeBillableWorkLogsAreAlreadyConnectedToADelimitationDocument");
  export const DelimitationUserQueryIsNotDefinedInApplicationConfiguration = new MessageKey("DelimitationDocumentMessage", "DelimitationUserQueryIsNotDefinedInApplicationConfiguration");
  export const BillableWorkLogMonth = new MessageKey("DelimitationDocumentMessage", "BillableWorkLogMonth");
  export const AddBillableWorkLogs = new MessageKey("DelimitationDocumentMessage", "AddBillableWorkLogs");
  export const RemoveBillableWorkLogs = new MessageKey("DelimitationDocumentMessage", "RemoveBillableWorkLogs");
}

export module DelimitationDocumentOperation {
  export const CreateDelimitaionDocument : Operations.ConstructSymbol_FromMany<DelimitationDocumentEntity, Working.WorkLogEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.CreateDelimitaionDocument");
  export const Save : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Save");
  export const Generate : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Generate");
  export const Send : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Send");
  export const Rollback : Operations.ExecuteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Rollback");
  export const Delete : Operations.DeleteSymbol<DelimitationDocumentEntity> = registerSymbol("Operation", "DelimitationDocumentOperation.Delete");
}

export const DelimitationDocumentState = new EnumType<DelimitationDocumentState>("DelimitationDocumentState");
export type DelimitationDocumentState =
  "Draft" |
  "Generated" |
  "Sent";

export const DelimitationLineEntity = new Type<DelimitationLineEntity>("DelimitationLine");
export interface DelimitationLineEntity extends Entities.Entity {
  Type: "DelimitationLine";
  delimitationDocument: Entities.Lite<DelimitationDocumentEntity>;
  orderPosition: Entities.Lite<OrderPositionEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  sumHours: number;
  state: DelimitationLineState;
}

export module DelimitationLineOperation {
  export const Save : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Save");
  export const Send : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Send");
  export const Rollback : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Rollback");
  export const Resolve : Operations.ExecuteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Resolve");
  export const Delete : Operations.DeleteSymbol<DelimitationLineEntity> = registerSymbol("Operation", "DelimitationLineOperation.Delete");
}

export const DelimitationLineState = new EnumType<DelimitationLineState>("DelimitationLineState");
export type DelimitationLineState =
  "Draft" |
  "Sent" |
  "Resolved";

export module DelimitationMessage {
  export const RealTimeSumHours = new MessageKey("DelimitationMessage", "RealTimeSumHours");
}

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
  wordTemplate: Entities.Lite<Word.WordTemplateEntity> | null;
  customer: Entities.Lite<CustomerEntity>;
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
}

export module OrderOperation {
  export const Create : Operations.ConstructSymbol_Simple<OrderEntity> = registerSymbol("Operation", "OrderOperation.Create");
  export const Save : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Save");
  export const Activate : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Activate");
  export const Reactivate : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Reactivate");
  export const BackToDraft : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.BackToDraft");
  export const Close : Operations.ExecuteSymbol<OrderEntity> = registerSymbol("Operation", "OrderOperation.Close");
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
  projects: Entities.MList<Entities.Lite<Working.ProjectEntity>>;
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

export const OrderTemplateMixin = new Type<OrderTemplateMixin>("OrderTemplateMixin");
export interface OrderTemplateMixin extends Entities.MixinEntity {
  Type: "OrderTemplateMixin";
  accountingKeyword: string | null;
  colorForBilling: string | null;
}

export const OrderTimeCategoryEntity = new Type<OrderTimeCategoryEntity>("OrderTimeCategory");
export interface OrderTimeCategoryEntity extends Entities.Entity {
  Type: "OrderTimeCategory";
  name: string;
  isDefault: boolean;
  order: Entities.Lite<OrderEntity>;
}

export const ResourceLedgerEntity = new Type<ResourceLedgerEntity>("ResourceLedger");
export interface ResourceLedgerEntity extends Entities.Entity {
  Type: "ResourceLedger";
  date: string /*DateOnly*/;
  billingDocument: Entities.Lite<BillingDocumentEntity> | null;
  orderPosition: Entities.Lite<OrderPositionEntity>;
  user: Entities.Lite<Authorization.UserEntity> | null;
  targetResource: Entities.Lite<Entities.Entity> | null;
  state: ResourceLedgerState;
  totalHours: number;
}

export const ResourceLedgerMoveHourModel = new Type<ResourceLedgerMoveHourModel>("ResourceLedgerMoveHourModel");
export interface ResourceLedgerMoveHourModel extends Entities.ModelEntity {
  Type: "ResourceLedgerMoveHourModel";
  targetResource: Entities.Entity;
  hour: number;
  sourceResourceLedger: ResourceLedgerEntity;
}

export module ResourceLedgerOperation {
  export const CreateResourceLedgerFromBillingDocument : Operations.ConstructSymbol_From<ResourceLedgerEntity, BillingDocumentEntity> = registerSymbol("Operation", "ResourceLedgerOperation.CreateResourceLedgerFromBillingDocument");
  export const Save : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Save");
  export const Send : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Send");
  export const Rollback : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Rollback");
  export const MoveHours : Operations.ExecuteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.MoveHours");
  export const Delete : Operations.DeleteSymbol<ResourceLedgerEntity> = registerSymbol("Operation", "ResourceLedgerOperation.Delete");
}

export const ResourceLedgerState = new EnumType<ResourceLedgerState>("ResourceLedgerState");
export type ResourceLedgerState =
  "Draft" |
  "Sent";

export const SpecialResourceEntity = new Type<SpecialResourceEntity>("SpecialResource");
export interface SpecialResourceEntity extends Entities.Entity {
  Type: "SpecialResource";
  accountName: string;
  resourceNumber: number;
}

export module SpecialResourceOperation {
  export const Save : Operations.ExecuteSymbol<SpecialResourceEntity> = registerSymbol("Operation", "SpecialResourceOperation.Save");
  export const Delete : Operations.DeleteSymbol<SpecialResourceEntity> = registerSymbol("Operation", "SpecialResourceOperation.Delete");
}

