//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'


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
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity>;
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

export module RoleDefinitionOperation {
  export const Save : Operations.ExecuteSymbol<RoleDefinitionEntity> = registerSymbol("Operation", "RoleDefinitionOperation.Save");
  export const Delete : Operations.DeleteSymbol<RoleDefinitionEntity> = registerSymbol("Operation", "RoleDefinitionOperation.Delete");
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

export module SkillCertificateFileType {
  export const Certificate : Files.FileTypeSymbol = registerSymbol("FileType", "SkillCertificateFileType.Certificate");
}

export const SkillEntity = new Type<SkillEntity>("Skill");
export interface SkillEntity extends Entities.Entity {
  Type: "Skill";
  group: Entities.Lite<SkillGroupEntity>;
  name: string;
  description: string | null;
}

export const SkillGroupEntity = new Type<SkillGroupEntity>("SkillGroup");
export interface SkillGroupEntity extends Entities.Entity {
  Type: "SkillGroup";
  name: string;
}

export module SkillGroupOperation {
  export const Save : Operations.ExecuteSymbol<SkillGroupEntity> = registerSymbol("Operation", "SkillGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillGroupEntity> = registerSymbol("Operation", "SkillGroupOperation.Delete");
}

export const SkillLevel = new EnumType<SkillLevel>("SkillLevel");
export type SkillLevel =
  "Beginner" |
  "Intermediate" |
  "Advanced" |
  "Professional" |
  "Master";

export const SkillMatrixModel = new Type<SkillMatrixModel>("SkillMatrixModel");
export interface SkillMatrixModel extends Entities.ModelEntity {
  Type: "SkillMatrixModel";
  user: Entities.Lite<Authorization.UserEntity> | null;
  skillGroup: Entities.Lite<SkillGroupEntity> | null;
  skill: Entities.Lite<SkillEntity> | null;
  level: SkillLevel | null;
  title: string | null;
}

export const SkillsetEntity = new Type<SkillsetEntity>("Skillset");
export interface SkillsetEntity extends Entities.Entity {
  Type: "Skillset";
  name: string;
  level: number;
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity>;
  leadership: string;
  mentoring: string;
  qualifications: string;
  communications: string;
  emotionalIntelligence: string;
  minSalary: number;
  maxSalary: number;
}

export module SkillsetOperation {
  export const Save : Operations.ExecuteSymbol<SkillsetEntity> = registerSymbol("Operation", "SkillsetOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillsetEntity> = registerSymbol("Operation", "SkillsetOperation.Delete");
}

export module SkillSubGroupOperation {
  export const Save : Operations.ExecuteSymbol<SkillEntity> = registerSymbol("Operation", "SkillSubGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillEntity> = registerSymbol("Operation", "SkillSubGroupOperation.Delete");
}

export const UserCareerMixin = new Type<UserCareerMixin>("UserCareerMixin");
export interface UserCareerMixin extends Entities.MixinEntity {
  Type: "UserCareerMixin";
}

export const UserSkillCertificateEmbedded = new Type<UserSkillCertificateEmbedded>("UserSkillCertificateEmbedded");
export interface UserSkillCertificateEmbedded extends Entities.EmbeddedEntity {
  Type: "UserSkillCertificateEmbedded";
  title: string;
  issuer: string | null;
  date: string /*DateOnly*/ | null;
  expireDate: string /*DateOnly*/ | null;
  certificateFile: Files.FilePathEmbedded | null;
}

export const UserSkillEntity = new Type<UserSkillEntity>("UserSkill");
export interface UserSkillEntity extends Entities.Entity {
  Type: "UserSkill";
  user: Entities.Lite<Authorization.UserEntity>;
  skill: SkillEntity;
  title: string;
  level: SkillLevel;
  certificates: Entities.MList<UserSkillCertificateEmbedded>;
  experiences: Entities.MList<UserSkillExperienceEmbedded>;
  trainings: Entities.MList<UserSkillTrainingEmbedded>;
}

export const UserSkillExperienceEmbedded = new Type<UserSkillExperienceEmbedded>("UserSkillExperienceEmbedded");
export interface UserSkillExperienceEmbedded extends Entities.EmbeddedEntity {
  Type: "UserSkillExperienceEmbedded";
  title: string;
  company: string | null;
  from: string /*DateOnly*/ | null;
  to: string /*DateOnly*/ | null;
}

export module UserSkillMessage {
  export const Optional = new MessageKey("UserSkillMessage", "Optional");
  export const SkillMatrix = new MessageKey("UserSkillMessage", "SkillMatrix");
  export const MySkills = new MessageKey("UserSkillMessage", "MySkills");
}

export module UserSkillOperation {
  export const Save : Operations.ExecuteSymbol<UserSkillEntity> = registerSymbol("Operation", "UserSkillOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserSkillEntity> = registerSymbol("Operation", "UserSkillOperation.Delete");
}

export const UserSkillTrainingEmbedded = new Type<UserSkillTrainingEmbedded>("UserSkillTrainingEmbedded");
export interface UserSkillTrainingEmbedded extends Entities.EmbeddedEntity {
  Type: "UserSkillTrainingEmbedded";
  title: string;
  institue: string | null;
  date: string /*DateOnly*/ | null;
  duration: number | null;
}

