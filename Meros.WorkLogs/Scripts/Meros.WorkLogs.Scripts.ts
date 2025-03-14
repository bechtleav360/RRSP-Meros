//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Tasks from '../../Meros.Tasks/Meros.Tasks'
import * as Orders from '../../Meros.Project/Orders/Meros.Project.Orders'
import * as Project from '../../Meros.Project/Meros.Project'


export const BillableBehaviour: EnumType<BillableBehaviour> = new EnumType<BillableBehaviour>("BillableBehaviour");
export type BillableBehaviour =
  "NotWorkable" |
  "Workable";

export const BillableUserGroupEntity: Type<BillableUserGroupEntity> = new Type<BillableUserGroupEntity>("BillableUserGroup");
export interface BillableUserGroupEntity extends Entities.Entity {
  Type: "BillableUserGroup";
  name: string;
  users: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
}

export namespace BillableUserGroupOperation {
  export const Save : Operations.ExecuteSymbol<BillableUserGroupEntity> = registerSymbol("Operation", "BillableUserGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<BillableUserGroupEntity> = registerSymbol("Operation", "BillableUserGroupOperation.Delete");
}

export const BillingRuleEntity: Type<BillingRuleEntity> = new Type<BillingRuleEntity>("BillingRule");
export interface BillingRuleEntity extends Entities.Entity {
  Type: "BillingRule";
  billingScript: Entities.Lite<BillingScriptEntity>;
  order: number;
  ifUserGroup: Entities.Lite<BillableUserGroupEntity> | null;
  ifLabels: Entities.MList<Entities.Lite<Tasks.LabelEntity>>;
  ifTask: Entities.Lite<Tasks.TaskEntity> | null;
  thenBehaviour: BillableBehaviour;
  thenOrderPosition: Entities.Lite<Orders.OrderPositionEntity> | null;
}

export const BillingRuleEvalEmbedded: Type<BillingRuleEvalEmbedded> = new Type<BillingRuleEvalEmbedded>("BillingRuleEvalEmbedded");
export interface BillingRuleEvalEmbedded extends Entities.EmbeddedEntity {
  Type: "BillingRuleEvalEmbedded";
  user: Entities.Lite<Authorization.UserEntity>;
  task: Entities.Lite<Tasks.TaskEntity>;
}

export const BillingRuleEvalModel: Type<BillingRuleEvalModel> = new Type<BillingRuleEvalModel>("BillingRuleEvalModel");
export interface BillingRuleEvalModel extends Entities.ModelEntity {
  Type: "BillingRuleEvalModel";
  test: BillingRuleEvalEmbedded | null;
}

export namespace BillingRuleMessage {
  export const Conditions: MessageKey = new MessageKey("BillingRuleMessage", "Conditions");
  export const AllTheNotNullConditionsShouldBeSatisfiedByAWorkLogAND: MessageKey = new MessageKey("BillingRuleMessage", "AllTheNotNullConditionsShouldBeSatisfiedByAWorkLogAND");
  export const Result: MessageKey = new MessageKey("BillingRuleMessage", "Result");
  export const Candidates: MessageKey = new MessageKey("BillingRuleMessage", "Candidates");
  export const ApplicableToOnlyConditions: MessageKey = new MessageKey("BillingRuleMessage", "ApplicableToOnlyConditions");
  export const ApplicableToConditionsAndPriority: MessageKey = new MessageKey("BillingRuleMessage", "ApplicableToConditionsAndPriority");
  export const SaveChangesFirst: MessageKey = new MessageKey("BillingRuleMessage", "SaveChangesFirst");
  export const NoRuleFound: MessageKey = new MessageKey("BillingRuleMessage", "NoRuleFound");
  export const WhenThenBehaviourIsWorkableOrderPositionCanNotBeEmpty: MessageKey = new MessageKey("BillingRuleMessage", "WhenThenBehaviourIsWorkableOrderPositionCanNotBeEmpty");
}

export const BillingScriptEntity: Type<BillingScriptEntity> = new Type<BillingScriptEntity>("BillingScript");
export interface BillingScriptEntity extends Entities.Entity {
  Type: "BillingScript";
  project: Entities.Lite<Project.ProjectEntity>;
  billingRules: Entities.MList<BillingRuleEntity>;
}

export namespace BillingScriptMessage {
  export const LabelDoesNotMatch: MessageKey = new MessageKey("BillingScriptMessage", "LabelDoesNotMatch");
  export const UserGroupDoesNotMatch: MessageKey = new MessageKey("BillingScriptMessage", "UserGroupDoesNotMatch");
  export const TaskDoesNotMatch: MessageKey = new MessageKey("BillingScriptMessage", "TaskDoesNotMatch");
  export const InheritedLabels: MessageKey = new MessageKey("BillingScriptMessage", "InheritedLabels");
  export const TaskAncestors: MessageKey = new MessageKey("BillingScriptMessage", "TaskAncestors");
  export const BelongingUserGroups: MessageKey = new MessageKey("BillingScriptMessage", "BelongingUserGroups");
  export const TableMode: MessageKey = new MessageKey("BillingScriptMessage", "TableMode");
  export const ScriptMode: MessageKey = new MessageKey("BillingScriptMessage", "ScriptMode");
  export const FindCandidateWorklogs: MessageKey = new MessageKey("BillingScriptMessage", "FindCandidateWorklogs");
  export const Matches: MessageKey = new MessageKey("BillingScriptMessage", "Matches");
  export const MatchesBecauseOfAncestor: MessageKey = new MessageKey("BillingScriptMessage", "MatchesBecauseOfAncestor");
  export const DoesNotMatch: MessageKey = new MessageKey("BillingScriptMessage", "DoesNotMatch");
  export const _0Matches: MessageKey = new MessageKey("BillingScriptMessage", "_0Matches");
  export const _0MatchesBecauseOfAncestor: MessageKey = new MessageKey("BillingScriptMessage", "_0MatchesBecauseOfAncestor");
  export const _0DoesNotMatch: MessageKey = new MessageKey("BillingScriptMessage", "_0DoesNotMatch");
  export const ThisRuleIsNotReachableBecauseAPreviousRuleIsAlwaysTrue: MessageKey = new MessageKey("BillingScriptMessage", "ThisRuleIsNotReachableBecauseAPreviousRuleIsAlwaysTrue");
}

export namespace BillingScriptOperation {
  export const Save : Operations.ExecuteSymbol<BillingScriptEntity> = registerSymbol("Operation", "BillingScriptOperation.Save");
}

