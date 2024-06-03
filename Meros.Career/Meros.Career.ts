//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'


export const CarrerPathEntity = new Type<CarrerPathEntity>("CarrerPath");
export interface CarrerPathEntity extends Entities.Entity {
  Type: "CarrerPath";
  name: string;
  description: string | null;
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity>;
  relatedToPractice: Entities.Lite<PracticeEntity> | null;
  specificSkills: Entities.MList<Entities.Lite<SkillEntity>>;
}

export const CarrerPathMode = new EnumType<CarrerPathMode>("CarrerPathMode");
export type CarrerPathMode =
  "UsersAndSkills" |
  "OnlyUsers" |
  "OnlySkills";

export module CarrerPathOperation {
  export const Save : Operations.ExecuteSymbol<CarrerPathEntity> = registerSymbol("Operation", "CarrerPathOperation.Save");
  export const Delete : Operations.DeleteSymbol<CarrerPathEntity> = registerSymbol("Operation", "CarrerPathOperation.Delete");
}

export const ExperienceEntity = new Type<ExperienceEntity>("Experience");
export interface ExperienceEntity extends Entities.Entity {
  Type: "Experience";
  projectName: string;
  company: string | null;
  description: string | null;
  from: string /*DateOnly*/ | null;
  to: string /*DateOnly*/ | null;
  user: Entities.Lite<Authorization.UserEntity>;
  usedSkills: Entities.MList<SkillEntity>;
}

export module ExperienceMessage {
  export const OpenInNewTab = new MessageKey("ExperienceMessage", "OpenInNewTab");
  export const PleaseFillOtherSkills = new MessageKey("ExperienceMessage", "PleaseFillOtherSkills");
}

export module ExperienceOperation {
  export const Save : Operations.ExecuteSymbol<ExperienceEntity> = registerSymbol("Operation", "ExperienceOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExperienceEntity> = registerSymbol("Operation", "ExperienceOperation.Delete");
}

export const LearningEntity = new Type<LearningEntity>("Learning");
export interface LearningEntity extends Entities.Entity {
  Type: "Learning";
  type: LearningType;
  name: string;
  issuer: string | null;
  description: string | null;
  url: string | null;
  duration: number | null;
  user: Entities.Lite<Authorization.UserEntity>;
  skill: Entities.Lite<SkillEntity>;
  date: string /*DateOnly*/ | null;
  expireDate: string /*DateOnly*/ | null;
  certificateFile: Files.FilePathEmbedded | null;
}

export module LearningOperation {
  export const Save : Operations.ExecuteSymbol<LearningEntity> = registerSymbol("Operation", "LearningOperation.Save");
  export const Delete : Operations.DeleteSymbol<LearningEntity> = registerSymbol("Operation", "LearningOperation.Delete");
}

export const LearningType = new EnumType<LearningType>("LearningType");
export type LearningType =
  "Course" |
  "Certificate";

export const OrganizationalUnitEntity = new Type<OrganizationalUnitEntity>("OrganizationalUnit");
export interface OrganizationalUnitEntity extends Entities.Entity {
  Type: "OrganizationalUnit";
  name: string;
}

export module OrganizationalUnitOperation {
  export const Save : Operations.ExecuteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Save");
  export const Delete : Operations.DeleteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Delete");
}

export const PositionEntity = new Type<PositionEntity>("Position");
export interface PositionEntity extends Entities.Entity {
  Type: "Position";
  name: string;
  description: string | null;
  carrerPath: Entities.Lite<CarrerPathEntity>;
  salaryRange: Entities.Lite<SalaryRangeEntity>;
}

export module PositionOperation {
  export const Save : Operations.ExecuteSymbol<PositionEntity> = registerSymbol("Operation", "PositionOperation.Save");
  export const Delete : Operations.DeleteSymbol<PositionEntity> = registerSymbol("Operation", "PositionOperation.Delete");
}

export const PracticeEntity = new Type<PracticeEntity>("Practice");
export interface PracticeEntity extends Entities.Entity {
  Type: "Practice";
  shortName: string;
  fullName: string;
  principal: Entities.Lite<Authorization.UserEntity>;
  practiceLead: Entities.Lite<Authorization.UserEntity> | null;
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity>;
  description: string | null;
  goals: string | null;
  tasks: string | null;
  technologies: string | null;
}

export module PracticeOperation {
  export const Save : Operations.ExecuteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Save");
  export const Delete : Operations.DeleteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Delete");
}

export const RoleAssignmentEmbedded = new Type<RoleAssignmentEmbedded>("RoleAssignmentEmbedded");
export interface RoleAssignmentEmbedded extends Entities.EmbeddedEntity {
  Type: "RoleAssignmentEmbedded";
  role: Entities.Lite<RoleDefinitionEntity>;
  status: RoleAssignmentStatus;
}

export const RoleAssignmentStatus = new EnumType<RoleAssignmentStatus>("RoleAssignmentStatus");
export type RoleAssignmentStatus =
  "Interested" |
  "Assigned";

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
  assignmentDuration: string;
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

export const SalaryRangeEntity = new Type<SalaryRangeEntity>("SalaryRange");
export interface SalaryRangeEntity extends Entities.Entity {
  Type: "SalaryRange";
  level: number;
  leadership: string | null;
  mentoring: string | null;
  qualifications: string | null;
  communications: string | null;
  emotionalIntelligence: string | null;
  minSalary: number;
  maxSalary: number;
}

export module SalaryRangeOperation {
  export const Save : Operations.ExecuteSymbol<SalaryRangeEntity> = registerSymbol("Operation", "SalaryRangeOperation.Save");
  export const Delete : Operations.DeleteSymbol<SalaryRangeEntity> = registerSymbol("Operation", "SalaryRangeOperation.Delete");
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
  keywordsBeginner: string | null;
  keywordsIntermediate: string | null;
  keywordsAdvanced: string | null;
  keywordsMaster: string | null;
}

export const SkillGroupEntity = new Type<SkillGroupEntity>("SkillGroup");
export interface SkillGroupEntity extends Entities.Entity {
  Type: "SkillGroup";
  name: string;
  isGeneral: boolean;
}

export module SkillGroupOperation {
  export const Save : Operations.ExecuteSymbol<SkillGroupEntity> = registerSymbol("Operation", "SkillGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillGroupEntity> = registerSymbol("Operation", "SkillGroupOperation.Delete");
}

export const SkillInterest = new EnumType<SkillInterest>("SkillInterest");
export type SkillInterest =
  "High" |
  "Low";

export const SkillLevel = new EnumType<SkillLevel>("SkillLevel");
export type SkillLevel =
  "Beginner" |
  "Intermediate" |
  "Advanced" |
  "Professional" |
  "Master";

export const SkillLiteModel = new Type<SkillLiteModel>("SkillLiteModel");
export interface SkillLiteModel extends Entities.ModelEntity {
  Type: "SkillLiteModel";
  group: Entities.Lite<SkillGroupEntity>;
  name: string;
}

export const SkillMatrixModel = new Type<SkillMatrixModel>("SkillMatrixModel");
export interface SkillMatrixModel extends Entities.ModelEntity {
  Type: "SkillMatrixModel";
  carrerPath: Entities.Lite<CarrerPathEntity>;
  includeGeneralSkills: boolean;
  carrerPathMode: CarrerPathMode;
  user: Entities.Lite<Authorization.UserEntity> | null;
  skillGroup: Entities.Lite<SkillGroupEntity> | null;
  skill: Entities.Lite<SkillEntity> | null;
  level: SkillLevel | null;
}

export module SkillSubGroupOperation {
  export const Save : Operations.ExecuteSymbol<SkillEntity> = registerSymbol("Operation", "SkillSubGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillEntity> = registerSymbol("Operation", "SkillSubGroupOperation.Delete");
}

export const UserCareerMixin = new Type<UserCareerMixin>("UserCareerMixin");
export interface UserCareerMixin extends Entities.MixinEntity {
  Type: "UserCareerMixin";
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity> | null;
  carrerPath: Entities.Lite<CarrerPathEntity> | null;
  position: Entities.Lite<PositionEntity> | null;
  practice: Entities.Lite<PracticeEntity> | null;
  roleAssigmnents: Entities.MList<RoleAssignmentEmbedded>;
}

export const UserSkillEntity = new Type<UserSkillEntity>("UserSkill");
export interface UserSkillEntity extends Entities.Entity {
  Type: "UserSkill";
  user: Entities.Lite<Authorization.UserEntity>;
  skill: SkillEntity;
  level: SkillLevel;
  interest: SkillInterest | null;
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

