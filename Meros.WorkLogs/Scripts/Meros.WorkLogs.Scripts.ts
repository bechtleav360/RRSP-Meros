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


export const BillableBehaviour = new EnumType<BillableBehaviour>("BillableBehaviour");
export type BillableBehaviour =
  "NotWorkable" |
  "Workable";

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

export const BillingRuleEntity = new Type<BillingRuleEntity>("BillingRule");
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

export const BillingRuleEvalEmbedded = new Type<BillingRuleEvalEmbedded>("BillingRuleEvalEmbedded");
export interface BillingRuleEvalEmbedded extends Entities.EmbeddedEntity {
  Type: "BillingRuleEvalEmbedded";
  user: Entities.Lite<Authorization.UserEntity>;
  task: Entities.Lite<Tasks.TaskEntity>;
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
  project: Entities.Lite<Project.ProjectEntity>;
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

