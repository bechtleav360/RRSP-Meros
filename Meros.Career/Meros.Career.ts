//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'


export const CandidateFor: EnumType<CandidateFor> = new EnumType<CandidateFor>("CandidateFor");
export type CandidateFor =
  "No" |
  "MicroRoles" |
  "MicroAndMacroRoles";

export const CareerPathEmbedded: Type<CareerPathEmbedded> = new Type<CareerPathEmbedded>("CareerPathEmbedded");
export interface CareerPathEmbedded extends Entities.EmbeddedEntity {
  Type: "CareerPathEmbedded";
  careerPath: Entities.Lite<CareerPathEntity>;
  specialization: Entities.Lite<CareerSpecializationEntity> | null;
  step: number | null;
}

export const CareerPathEntity: Type<CareerPathEntity> = new Type<CareerPathEntity>("CareerPath");
export interface CareerPathEntity extends Entities.Entity, ICareerPath {
  Type: "CareerPath";
  name: string;
  description: string | null;
  minSalaryForDiagram: number;
  maxSalaryForDiagram: number;
  order: number;
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity>;
  skills: Entities.MList<SkillInGroupEmbedded>;
}

export const CareerPathMode: EnumType<CareerPathMode> = new EnumType<CareerPathMode>("CareerPathMode");
export type CareerPathMode =
  "UsersAndSkills" |
  "OnlyUsers" |
  "OnlySkills";

export namespace CareerPathOperation {
  export const Save : Operations.ExecuteSymbol<CareerPathEntity> = registerSymbol("Operation", "CareerPathOperation.Save");
  export const Delete : Operations.DeleteSymbol<CareerPathEntity> = registerSymbol("Operation", "CareerPathOperation.Delete");
}

export const CareerPathStepEntity: Type<CareerPathStepEntity> = new Type<CareerPathStepEntity>("CareerPathStep");
export interface CareerPathStepEntity extends Entities.Entity {
  Type: "CareerPathStep";
  career: Entities.Lite<ICareerPath>;
  step: number;
  skillLevels: Entities.MList<SkillLevelEmbedded>;
}

export const CareerPathStepLiteModel: Type<CareerPathStepLiteModel> = new Type<CareerPathStepLiteModel>("CareerPathStepLiteModel");
export interface CareerPathStepLiteModel extends Entities.ModelEntity {
  Type: "CareerPathStepLiteModel";
  careerPath: Entities.Lite<ICareerPath>;
  step: number;
}

export namespace CareerPathStepOperation {
  export const Save : Operations.ExecuteSymbol<CareerPathStepEntity> = registerSymbol("Operation", "CareerPathStepOperation.Save");
  export const Delete : Operations.DeleteSymbol<CareerPathStepEntity> = registerSymbol("Operation", "CareerPathStepOperation.Delete");
}

export const CareerSkillGroupEntity: Type<CareerSkillGroupEntity> = new Type<CareerSkillGroupEntity>("CareerSkillGroup");
export interface CareerSkillGroupEntity extends Entities.Entity {
  Type: "CareerSkillGroup";
  name: string;
}

export namespace CareerSkillGroupOperation {
  export const Save : Operations.ExecuteSymbol<CareerSkillGroupEntity> = registerSymbol("Operation", "CareerSkillGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<CareerSkillGroupEntity> = registerSymbol("Operation", "CareerSkillGroupOperation.Delete");
}

export const CareerSpecializationEntity: Type<CareerSpecializationEntity> = new Type<CareerSpecializationEntity>("CareerSpecialization");
export interface CareerSpecializationEntity extends Entities.Entity, ICareerPath {
  Type: "CareerSpecialization";
  careerPath: Entities.Lite<CareerPathEntity>;
  name: string;
  description: string | null;
  minSalaryForDiagram: number | null;
  maxSalaryForDiagram: number | null;
  order: number;
  relatedToPractice: Entities.Lite<PracticeEntity> | null;
  skills: Entities.MList<SkillInGroupEmbedded>;
}

export namespace CareerSpecializationOperation {
  export const Save : Operations.ExecuteSymbol<CareerSpecializationEntity> = registerSymbol("Operation", "CareerSpecializationOperation.Save");
  export const Delete : Operations.DeleteSymbol<CareerSpecializationEntity> = registerSymbol("Operation", "CareerSpecializationOperation.Delete");
}

export const CertificateEntity: Type<CertificateEntity> = new Type<CertificateEntity>("Certificate");
export interface CertificateEntity extends Entities.Entity {
  Type: "Certificate";
  name: string;
  issuer: string | null;
  level: string | null;
  role: string | null;
  product: string | null;
  subject: string | null;
  renewalFrequency: number | null;
  lastUpdated: string /*DateOnly*/ | null;
  examPrice: number | null;
  url: string | null;
  description: string | null;
  skillLevels: Entities.MList<SkillLevelEmbedded>;
  dependencies: Entities.MList<Entities.Lite<CertificateEntity>>;
}

export namespace CertificateOperation {
  export const Save : Operations.ExecuteSymbol<CertificateEntity> = registerSymbol("Operation", "CertificateOperation.Save");
  export const ConvertInTraining : Operations.ConstructSymbol_From<TrainingEntity, CertificateEntity> = registerSymbol("Operation", "CertificateOperation.ConvertInTraining");
  export const Delete : Operations.DeleteSymbol<CertificateEntity> = registerSymbol("Operation", "CertificateOperation.Delete");
}

export const ChangeGlobalKeyModel: Type<ChangeGlobalKeyModel> = new Type<ChangeGlobalKeyModel>("ChangeGlobalKeyModel");
export interface ChangeGlobalKeyModel extends Entities.ModelEntity {
  Type: "ChangeGlobalKeyModel";
  oldGlobalKey: string | null;
  newGlobalKey: string;
  newGlobalKey2: string;
}

export const CourseTypeEntity: Type<CourseTypeEntity> = new Type<CourseTypeEntity>("CourseType");
export interface CourseTypeEntity extends Entities.Entity {
  Type: "CourseType";
  name: string;
  duration: number | null;
  skillLevel: Entities.MList<SkillLevelEmbedded>;
}

export namespace CourseTypeOperation {
  export const Save : Operations.ExecuteSymbol<CourseTypeEntity> = registerSymbol("Operation", "CourseTypeOperation.Save");
  export const Delete : Operations.DeleteSymbol<CourseTypeEntity> = registerSymbol("Operation", "CourseTypeOperation.Delete");
}

export const ExperienceEntity: Type<ExperienceEntity> = new Type<ExperienceEntity>("Experience");
export interface ExperienceEntity extends Entities.Entity {
  Type: "Experience";
  projectName: string;
  customer: string | null;
  inPreviousEmployer: boolean;
  description: string | null;
  from: string /*DateOnly*/ | null;
  to: string /*DateOnly*/ | null;
  user: Entities.Lite<Authorization.UserEntity>;
  usedSkills: Entities.MList<SkillEntity>;
}

export namespace ExperienceMessage {
  export const OpenInNewTab: MessageKey = new MessageKey("ExperienceMessage", "OpenInNewTab");
  export const PleaseFillOtherSkills: MessageKey = new MessageKey("ExperienceMessage", "PleaseFillOtherSkills");
  export const Skill: MessageKey = new MessageKey("ExperienceMessage", "Skill");
}

export namespace ExperienceOperation {
  export const Save : Operations.ExecuteSymbol<ExperienceEntity> = registerSymbol("Operation", "ExperienceOperation.Save");
  export const Delete : Operations.DeleteSymbol<ExperienceEntity> = registerSymbol("Operation", "ExperienceOperation.Delete");
}

export interface ICareerPath extends Entities.Entity {
}

export const OrganizationalUnitEntity: Type<OrganizationalUnitEntity> = new Type<OrganizationalUnitEntity>("OrganizationalUnit");
export interface OrganizationalUnitEntity extends Entities.Entity {
  Type: "OrganizationalUnit";
  name: string;
  principals: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  order: number;
}

export namespace OrganizationalUnitOperation {
  export const Save : Operations.ExecuteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Save");
  export const Delete : Operations.DeleteSymbol<OrganizationalUnitEntity> = registerSymbol("Operation", "OrganizationalUnitOperation.Delete");
}

export namespace PositionMessage {
  export const WarningThisPositionCouldBeReferencedBy0UsersButWeCanNotBeSureWithoutTheGlobalKey: MessageKey = new MessageKey("PositionMessage", "WarningThisPositionCouldBeReferencedBy0UsersButWeCanNotBeSureWithoutTheGlobalKey");
  export const WarningThisPositionIsReferencedBy0Users: MessageKey = new MessageKey("PositionMessage", "WarningThisPositionIsReferencedBy0Users");
  export const ThePositionIsNotUsed: MessageKey = new MessageKey("PositionMessage", "ThePositionIsNotUsed");
}

export const PracticeEntity: Type<PracticeEntity> = new Type<PracticeEntity>("Practice");
export interface PracticeEntity extends Entities.Entity {
  Type: "Practice";
  shortName: string;
  fullName: string;
  order: number;
  principalForNotifications: Entities.Lite<Authorization.UserEntity> | null;
  practiceLeads: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity>;
  description: string | null;
  goals: string | null;
  tasks: string | null;
  technologies: string | null;
  state: PracticeState;
}

export namespace PracticeOperation {
  export const Save : Operations.ExecuteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Save");
  export const Reactivate : Operations.ExecuteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Reactivate");
  export const Deactivate : Operations.ExecuteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Deactivate");
  export const Delete : Operations.DeleteSymbol<PracticeEntity> = registerSymbol("Operation", "PracticeOperation.Delete");
}

export const PracticeState: EnumType<PracticeState> = new EnumType<PracticeState>("PracticeState");
export type PracticeState =
  "New" |
  "Active" |
  "Deactivated";

export const RoleAssignmentEntity: Type<RoleAssignmentEntity> = new Type<RoleAssignmentEntity>("RoleAssignment");
export interface RoleAssignmentEntity extends Entities.Entity {
  Type: "RoleAssignment";
  creationDate: string /*DateTime*/;
  user: Entities.Lite<Authorization.UserEntity>;
  role: Entities.Lite<RoleDefinitionEntity>;
  scope: Entities.Lite<Entities.Entity> | null;
  status: RoleAssignmentStatus;
  fromDate: string /*DateOnly*/ | null;
  toDate: string /*DateOnly*/ | null;
  letterOfApplication: string | null;
}

export namespace RoleAssignmentMessage {
  export const AssignedTo0: MessageKey = new MessageKey("RoleAssignmentMessage", "AssignedTo0");
  export const IAmInterested: MessageKey = new MessageKey("RoleAssignmentMessage", "IAmInterested");
  export const PendingConfirmation: MessageKey = new MessageKey("RoleAssignmentMessage", "PendingConfirmation");
}

export namespace RoleAssignmentOperation {
  export const Save : Operations.ExecuteSymbol<RoleAssignmentEntity> = registerSymbol("Operation", "RoleAssignmentOperation.Save");
  export const Delete : Operations.DeleteSymbol<RoleAssignmentEntity> = registerSymbol("Operation", "RoleAssignmentOperation.Delete");
}

export const RoleAssignmentStatus: EnumType<RoleAssignmentStatus> = new EnumType<RoleAssignmentStatus>("RoleAssignmentStatus");
export type RoleAssignmentStatus =
  "Interested" |
  "Assigned" |
  "Rejected" |
  "Finished";

export const RoleDefinitionEntity: Type<RoleDefinitionEntity> = new Type<RoleDefinitionEntity>("RoleDefinition");
export interface RoleDefinitionEntity extends Entities.Entity {
  Type: "RoleDefinition";
  name: string;
  type: RoleDefinitionType;
  scope: RoleDefinitionScope;
  maxHours: number | null;
  assignmentDuration: string | null;
  description: string | null;
  tasks: string | null;
  requirements: string | null;
}

export namespace RoleDefinitionMessage {
  export const MicroRoles: MessageKey = new MessageKey("RoleDefinitionMessage", "MicroRoles");
  export const MacroRoles: MessageKey = new MessageKey("RoleDefinitionMessage", "MacroRoles");
  export const CurrentPosition: MessageKey = new MessageKey("RoleDefinitionMessage", "CurrentPosition");
  export const Level0: MessageKey = new MessageKey("RoleDefinitionMessage", "Level0");
  export const LevelGTOE0: MessageKey = new MessageKey("RoleDefinitionMessage", "LevelGTOE0");
  export const NotSet: MessageKey = new MessageKey("RoleDefinitionMessage", "NotSet");
}

export namespace RoleDefinitionOperation {
  export const Save : Operations.ExecuteSymbol<RoleDefinitionEntity> = registerSymbol("Operation", "RoleDefinitionOperation.Save");
  export const Delete : Operations.DeleteSymbol<RoleDefinitionEntity> = registerSymbol("Operation", "RoleDefinitionOperation.Delete");
}

export const RoleDefinitionScope: EnumType<RoleDefinitionScope> = new EnumType<RoleDefinitionScope>("RoleDefinitionScope");
export type RoleDefinitionScope =
  "AVS" |
  "OrganizationalUnit" |
  "Practice";

export const RoleDefinitionType: EnumType<RoleDefinitionType> = new EnumType<RoleDefinitionType>("RoleDefinitionType");
export type RoleDefinitionType =
  "MicroRole" |
  "MacroRole";

export const SalaryRangeEntity: Type<SalaryRangeEntity> = new Type<SalaryRangeEntity>("SalaryRange");
export interface SalaryRangeEntity extends Entities.Entity {
  Type: "SalaryRange";
  minSalary: number;
  maxSalary: number;
}

export namespace SalaryRangeOperation {
  export const Save : Operations.ExecuteSymbol<SalaryRangeEntity> = registerSymbol("Operation", "SalaryRangeOperation.Save");
  export const Delete : Operations.DeleteSymbol<SalaryRangeEntity> = registerSymbol("Operation", "SalaryRangeOperation.Delete");
}

export namespace SkillCertificateFileType {
  export const Certificate : Files.FileTypeSymbol = registerSymbol("FileType", "SkillCertificateFileType.Certificate");
}

export const SkillEntity: Type<SkillEntity> = new Type<SkillEntity>("Skill");
export interface SkillEntity extends Entities.Entity {
  Type: "Skill";
  name: string;
  order: number;
  numLevels: number;
  description: string | null;
  state: SkillState;
  group: Entities.Lite<SkillSubTopicEntity> | null;
  levelDescriptions: Entities.MList<SkillLevelDescriptionEmbedded>;
}

export const SkillEvaluationStatus: EnumType<SkillEvaluationStatus> = new EnumType<SkillEvaluationStatus>("SkillEvaluationStatus");
export type SkillEvaluationStatus =
  "Idle" |
  "UserEvaluation" |
  "PrincipalEvaluation" |
  "Alignment";

export const SkillInGroupEmbedded: Type<SkillInGroupEmbedded> = new Type<SkillInGroupEmbedded>("SkillInGroupEmbedded");
export interface SkillInGroupEmbedded extends Entities.EmbeddedEntity {
  Type: "SkillInGroupEmbedded";
  skill: Entities.Lite<SkillEntity>;
  group: Entities.Lite<CareerSkillGroupEntity>;
}

export const SkillInterest: EnumType<SkillInterest> = new EnumType<SkillInterest>("SkillInterest");
export type SkillInterest =
  "High" |
  "Low";

export const SkillLevelDescriptionEmbedded: Type<SkillLevelDescriptionEmbedded> = new Type<SkillLevelDescriptionEmbedded>("SkillLevelDescriptionEmbedded");
export interface SkillLevelDescriptionEmbedded extends Entities.EmbeddedEntity {
  Type: "SkillLevelDescriptionEmbedded";
  level: number;
  description: string | null;
}

export const SkillLevelEmbedded: Type<SkillLevelEmbedded> = new Type<SkillLevelEmbedded>("SkillLevelEmbedded");
export interface SkillLevelEmbedded extends Entities.EmbeddedEntity {
  Type: "SkillLevelEmbedded";
  skill: SkillEntity;
  level: number;
}

export const SkillLiteModel: Type<SkillLiteModel> = new Type<SkillLiteModel>("SkillLiteModel");
export interface SkillLiteModel extends Entities.ModelEntity {
  Type: "SkillLiteModel";
  name: string;
  group: Entities.Lite<SkillSubTopicEntity> | null;
  numLevels: number;
  state: SkillState;
}

export const SkillMatrixModel: Type<SkillMatrixModel> = new Type<SkillMatrixModel>("SkillMatrixModel");
export interface SkillMatrixModel extends Entities.ModelEntity {
  Type: "SkillMatrixModel";
  careerPath: Entities.Lite<CareerPathEntity>;
  careerPathMode: CareerPathMode;
  user: Entities.Lite<Authorization.UserEntity> | null;
  onlyActiveUsers: boolean;
  skills: Entities.MList<Entities.Lite<SkillEntity>>;
}

export namespace SkillOperation {
  export const Save : Operations.ExecuteSymbol<SkillEntity> = registerSymbol("Operation", "SkillOperation.Save");
  export const Accept : Operations.ExecuteSymbol<SkillEntity> = registerSymbol("Operation", "SkillOperation.Accept");
  export const Reject : Operations.ExecuteSymbol<SkillEntity> = registerSymbol("Operation", "SkillOperation.Reject");
  export const Rollback : Operations.ExecuteSymbol<SkillEntity> = registerSymbol("Operation", "SkillOperation.Rollback");
  export const DeleteWithConnections : Operations.DeleteSymbol<SkillEntity> = registerSymbol("Operation", "SkillOperation.DeleteWithConnections");
  export const Delete : Operations.DeleteSymbol<SkillEntity> = registerSymbol("Operation", "SkillOperation.Delete");
}

export namespace SkillPermission {
  export const ManageSkills : Basics.PermissionSymbol = registerSymbol("Permission", "SkillPermission.ManageSkills");
}

export const SkillState: EnumType<SkillState> = new EnumType<SkillState>("SkillState");
export type SkillState =
  "Draft" |
  "Accepted" |
  "Rejected";

export const SkillSubTopicEntity: Type<SkillSubTopicEntity> = new Type<SkillSubTopicEntity>("SkillSubTopic");
export interface SkillSubTopicEntity extends Entities.Entity {
  Type: "SkillSubTopic";
  name: string;
  topic: Entities.Lite<SkillTopicEntity>;
}

export const SkillSubTopicLiteModel: Type<SkillSubTopicLiteModel> = new Type<SkillSubTopicLiteModel>("SkillSubTopicLiteModel");
export interface SkillSubTopicLiteModel extends Entities.ModelEntity {
  Type: "SkillSubTopicLiteModel";
  name: string;
  topic: Entities.Lite<SkillTopicEntity>;
}

export namespace SkillSubTopicOperation {
  export const Save : Operations.ExecuteSymbol<SkillSubTopicEntity> = registerSymbol("Operation", "SkillSubTopicOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillSubTopicEntity> = registerSymbol("Operation", "SkillSubTopicOperation.Delete");
}

export const SkillTopicEntity: Type<SkillTopicEntity> = new Type<SkillTopicEntity>("SkillTopic");
export interface SkillTopicEntity extends Entities.Entity {
  Type: "SkillTopic";
  name: string;
}

export namespace SkillTopicOperation {
  export const Save : Operations.ExecuteSymbol<SkillTopicEntity> = registerSymbol("Operation", "SkillTopicOperation.Save");
  export const Delete : Operations.DeleteSymbol<SkillTopicEntity> = registerSymbol("Operation", "SkillTopicOperation.Delete");
}

export const TrainingEntity: Type<TrainingEntity> = new Type<TrainingEntity>("Training");
export interface TrainingEntity extends Entities.Entity {
  Type: "Training";
  name: string;
  type: TrainingType;
  issuer: string | null;
  description: string | null;
  duration: number | null;
  price: number | null;
  url: string | null;
  skillLevels: Entities.MList<SkillLevelEmbedded>;
}

export namespace TrainingOperation {
  export const Save : Operations.ExecuteSymbol<TrainingEntity> = registerSymbol("Operation", "TrainingOperation.Save");
  export const ConvertInCertificate : Operations.ConstructSymbol_From<CertificateEntity, TrainingEntity> = registerSymbol("Operation", "TrainingOperation.ConvertInCertificate");
  export const Delete : Operations.DeleteSymbol<TrainingEntity> = registerSymbol("Operation", "TrainingOperation.Delete");
}

export const TrainingType: EnumType<TrainingType> = new EnumType<TrainingType>("TrainingType");
export type TrainingType =
  "Course";

export namespace UserCareerMessage {
  export const ThisKeyIsNotValid: MessageKey = new MessageKey("UserCareerMessage", "ThisKeyIsNotValid");
  export const PleaseIntroduceGlobalKey: MessageKey = new MessageKey("UserCareerMessage", "PleaseIntroduceGlobalKey");
  export const GlobalKey: MessageKey = new MessageKey("UserCareerMessage", "GlobalKey");
  export const UserKey: MessageKey = new MessageKey("UserCareerMessage", "UserKey");
  export const EncryptedWithGlobalKey: MessageKey = new MessageKey("UserCareerMessage", "EncryptedWithGlobalKey");
  export const Introduce0ToChangeIt: MessageKey = new MessageKey("UserCareerMessage", "Introduce0ToChangeIt");
  export const Introduce0ToSeeIt: MessageKey = new MessageKey("UserCareerMessage", "Introduce0ToSeeIt");
  export const ChangeGlobalKey: MessageKey = new MessageKey("UserCareerMessage", "ChangeGlobalKey");
  export const SendEmail: MessageKey = new MessageKey("UserCareerMessage", "SendEmail");
}

export const UserCareerMixin: Type<UserCareerMixin> = new Type<UserCareerMixin>("UserCareerMixin");
export interface UserCareerMixin extends Entities.MixinEntity {
  Type: "UserCareerMixin";
  firstName: string;
  lastName: string;
  organizationalUnit: Entities.Lite<OrganizationalUnitEntity> | null;
  practice: Entities.Lite<PracticeEntity> | null;
  careerPaths: Entities.MList<CareerPathEmbedded>;
  entryDate: string /*DateOnly*/ | null;
  candidateFor: CandidateFor | null;
  skillEvaluationStatus: SkillEvaluationStatus;
  receiverFromRolesInterest: boolean;
}

export namespace UserCareerOperation {
  export const ChangeKey : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "UserCareerOperation.ChangeKey");
}

export namespace UserCareerPermission {
  export const ShowGlobalKey : Basics.PermissionSymbol = registerSymbol("Permission", "UserCareerPermission.ShowGlobalKey");
}

export const UserCertificateEntity: Type<UserCertificateEntity> = new Type<UserCertificateEntity>("UserCertificate");
export interface UserCertificateEntity extends Entities.Entity {
  Type: "UserCertificate";
  user: Entities.Lite<Authorization.UserEntity>;
  certificate: Entities.Lite<CertificateEntity>;
  date: string /*DateOnly*/ | null;
  expireDate: string /*DateOnly*/ | null;
  cetificationCode: string | null;
  notes: string | null;
  certificateFile: Files.FilePathEmbedded | null;
}

export namespace UserCertificateOperation {
  export const Save : Operations.ExecuteSymbol<UserCertificateEntity> = registerSymbol("Operation", "UserCertificateOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserCertificateEntity> = registerSymbol("Operation", "UserCertificateOperation.Delete");
}

export const UserSkillEntity: Type<UserSkillEntity> = new Type<UserSkillEntity>("UserSkill");
export interface UserSkillEntity extends Entities.Entity {
  Type: "UserSkill";
  user: Entities.Lite<Authorization.UserEntity>;
  skill: SkillEntity;
  skillLevelFromTalent: number | null;
  talentAnswered: boolean;
  skillLevelFromPrincipal: number | null;
  principalAnswered: boolean;
  skillLevel: number | null;
  newSkillLevel: number | null;
  interestFromTalent: SkillInterest | null;
}

export namespace UserSkillEvaluationOperation {
  export const StartUserEvaluation : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "UserSkillEvaluationOperation.StartUserEvaluation");
  export const FinishUserEvaluation : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "UserSkillEvaluationOperation.FinishUserEvaluation");
  export const FinishPrincipalEvaluation : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "UserSkillEvaluationOperation.FinishPrincipalEvaluation");
  export const FinishEvaluationAlignment : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "UserSkillEvaluationOperation.FinishEvaluationAlignment");
  export const RestartEvaluation : Operations.ExecuteSymbol<Authorization.UserEntity> = registerSymbol("Operation", "UserSkillEvaluationOperation.RestartEvaluation");
}

export namespace UserSkillMessage {
  export const Optional: MessageKey = new MessageKey("UserSkillMessage", "Optional");
  export const SkillMatrix: MessageKey = new MessageKey("UserSkillMessage", "SkillMatrix");
  export const MySkills: MessageKey = new MessageKey("UserSkillMessage", "MySkills");
}

export namespace UserSkillOperation {
  export const Save : Operations.ExecuteSymbol<UserSkillEntity> = registerSymbol("Operation", "UserSkillOperation.Save");
  export const CopyTalent : Operations.ExecuteSymbol<UserSkillEntity> = registerSymbol("Operation", "UserSkillOperation.CopyTalent");
  export const Delete : Operations.DeleteSymbol<UserSkillEntity> = registerSymbol("Operation", "UserSkillOperation.Delete");
}

export const UserTrainingEntity: Type<UserTrainingEntity> = new Type<UserTrainingEntity>("UserTraining");
export interface UserTrainingEntity extends Entities.Entity {
  Type: "UserTraining";
  user: Entities.Lite<Authorization.UserEntity>;
  training: Entities.Lite<TrainingEntity>;
  startDate: string /*DateOnly*/ | null;
  endDate: string /*DateOnly*/ | null;
  notes: string | null;
  assistanceCertificateFile: Files.FilePathEmbedded | null;
}

export namespace UserTrainingOperation {
  export const Save : Operations.ExecuteSymbol<UserTrainingEntity> = registerSymbol("Operation", "UserTrainingOperation.Save");
  export const Delete : Operations.DeleteSymbol<UserTrainingEntity> = registerSymbol("Operation", "UserTrainingOperation.Delete");
}

