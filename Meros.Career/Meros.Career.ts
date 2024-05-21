//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


export module OrganizationalRoleOperation {
  export const Save : Operations.ExecuteSymbol<RoleDefinitionEntity> = registerSymbol("Operation", "OrganizationalRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<RoleDefinitionEntity> = registerSymbol("Operation", "OrganizationalRoleOperation.Delete");
}

export const OrganizationalUnitEntity = new Type<OrganizationalUnitEntity>("OrganizationalUnit");
export interface OrganizationalUnitEntity extends Entities.Entity {
  Type: "OrganizationalUnit";
  name: string;
  principal: Entities.Lite<Authorization.UserEntity>;
}

export module OrganizationalUnitOperation {
  export const Save : Operations.ExecuteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Save");
  export const Delete : Operations.DeleteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Delete");
}

export const PracticeEntity = new Type<PracticeEntity>("Practice");
export interface PracticeEntity extends Entities.Entity {
  Type: "Practice";
  name: string;
  bar: Entities.Lite<OrganizationalUnitEntity>;
}

export module PracticeOperation {
  export const Save : Operations.ExecuteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Save");
  export const Delete : Operations.DeleteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Delete");
}

export const RoleDefinitionEntity = new Type<RoleDefinitionEntity>("RoleDefinition");
export interface RoleDefinitionEntity extends Entities.Entity {
  Type: "RoleDefinition";
  name: string;
  type: RoleDefinitionType;
  description: string;
  tasks: Entities.MList<RoleTaskEmbedded>;
  requirements: Entities.MList<RoleRequirementsEmbedded>;
  scope: Entities.Lite<Entities.Entity> | null;
  maxHours: string;
  assignmentDuiration: string;
}

export const RoleDefinitionType = new EnumType<RoleDefinitionType>("RoleDefinitionType");
export type RoleDefinitionType =
  "MicroRole" |
  "MacroRole";

export const RoleRequirementsEmbedded = new Type<RoleRequirementsEmbedded>("RoleRequirementsEmbedded");
export interface RoleRequirementsEmbedded extends Entities.EmbeddedEntity {
  Type: "RoleRequirementsEmbedded";
  description: string;
}

export const RoleTaskEmbedded = new Type<RoleTaskEmbedded>("RoleTaskEmbedded");
export interface RoleTaskEmbedded extends Entities.EmbeddedEntity {
  Type: "RoleTaskEmbedded";
  description: string;
}

export const UserCareerMixin = new Type<UserCareerMixin>("UserCareerMixin");
export interface UserCareerMixin extends Entities.MixinEntity {
  Type: "UserCareerMixin";
}

