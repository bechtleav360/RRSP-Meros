//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../../Framework/Signum/React/Signum.Basics'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Career from '../Meros.Career'
import * as Word from '../../../Framework/Extensions/Signum.Word/Signum.Word'


export const AgreementDownloadModel: Type<AgreementDownloadModel> = new Type<AgreementDownloadModel>("AgreementDownloadModel");
export interface AgreementDownloadModel extends Entities.ModelEntity {
  Type: "AgreementDownloadModel";
  downloadAll: boolean;
  practice: Entities.Lite<Career.PracticeEntity> | null;
}

export const AgreementEntity: Type<AgreementEntity> = new Type<AgreementEntity>("Agreement");
export interface AgreementEntity extends Entities.Entity {
  Type: "Agreement";
  user: Entities.Lite<Authorization.UserEntity>;
  agreedOn: string /*DateOnly*/;
  state: AgreementState;
  previous: Entities.Lite<AgreementEntity> | null;
  targets: Entities.MList<AgreementTargetEntity>;
  pDFDocument: Files.FilePathEmbedded | null;
}

export namespace AgreementFileType {
  export const PDFFileType : Files.FileTypeSymbol = registerSymbol("FileType", "AgreementFileType.PDFFileType");
}

export namespace AgreementMessage {
  export const ThisPlanIsNotTheLastPlan: MessageKey = new MessageKey("AgreementMessage", "ThisPlanIsNotTheLastPlan");
  export const BackToCurrent: MessageKey = new MessageKey("AgreementMessage", "BackToCurrent");
  export const Next: MessageKey = new MessageKey("AgreementMessage", "Next");
  export const TargetText: MessageKey = new MessageKey("AgreementMessage", "TargetText");
  export const PleaseEnterTargetDescription: MessageKey = new MessageKey("AgreementMessage", "PleaseEnterTargetDescription");
  export const ShowAll: MessageKey = new MessageKey("AgreementMessage", "ShowAll");
  export const GeneralSkills: MessageKey = new MessageKey("AgreementMessage", "GeneralSkills");
  export const CreateCertificate: MessageKey = new MessageKey("AgreementMessage", "CreateCertificate");
  export const CreateTraining: MessageKey = new MessageKey("AgreementMessage", "CreateTraining");
  export const AddAComment: MessageKey = new MessageKey("AgreementMessage", "AddAComment");
  export const LetYourPricipleKnowWhatYouWishToRevise: MessageKey = new MessageKey("AgreementMessage", "LetYourPricipleKnowWhatYouWishToRevise");
  export const HelpTextRejectionComment: MessageKey = new MessageKey("AgreementMessage", "HelpTextRejectionComment");
  export const TheRejectionMessageWasSendToYourPrincipal: MessageKey = new MessageKey("AgreementMessage", "TheRejectionMessageWasSendToYourPrincipal");
  export const AgreementRejection: MessageKey = new MessageKey("AgreementMessage", "AgreementRejection");
  export const User0RejectedTheAgreementMadePreviousWithTheFollowingComment1: MessageKey = new MessageKey("AgreementMessage", "User0RejectedTheAgreementMadePreviousWithTheFollowingComment1");
  export const DownloadSelection: MessageKey = new MessageKey("AgreementMessage", "DownloadSelection");
  export const Download: MessageKey = new MessageKey("AgreementMessage", "Download");
  export const YouCannotGeneratePDFsFromAgreementsThatAreNotActiveOrClosed: MessageKey = new MessageKey("AgreementMessage", "YouCannotGeneratePDFsFromAgreementsThatAreNotActiveOrClosed");
  export const ThisPlanShouldBeClosedFirst: MessageKey = new MessageKey("AgreementMessage", "ThisPlanShouldBeClosedFirst");
  export const OnlyTheTalentCanSetThis: MessageKey = new MessageKey("AgreementMessage", "OnlyTheTalentCanSetThis");
  export const OnlyThePrincipalCanSetThis: MessageKey = new MessageKey("AgreementMessage", "OnlyThePrincipalCanSetThis");
}

export const AgreementModel: Type<AgreementModel> = new Type<AgreementModel>("AgreementModel");
export interface AgreementModel extends Entities.ModelEntity {
  Type: "AgreementModel";
  career: Entities.Lite<Career.CareerPathEntity>;
  groupSteps: Entities.MList<GroupStepEmbedded>;
  skills: Entities.MList<Career.SkillEntity>;
}

export namespace AgreementOperation {
  export const CreateAgreementFromUser : Operations.ConstructSymbol_From<AgreementEntity, Authorization.UserEntity> = registerSymbol("Operation", "AgreementOperation.CreateAgreementFromUser");
  export const CreateNext : Operations.ConstructSymbol_From<AgreementEntity, AgreementEntity> = registerSymbol("Operation", "AgreementOperation.CreateNext");
  export const AcceptByPrincipal : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.AcceptByPrincipal");
  export const AcceptByTalent : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.AcceptByTalent");
  export const Reject : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.Reject");
  export const BackToDraft : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.BackToDraft");
  export const Close : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.Close");
  export const Reopen : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.Reopen");
  export const Save : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.Save");
  export const GeneratePDFDocument : Operations.ExecuteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.GeneratePDFDocument");
  export const Delete : Operations.DeleteSymbol<AgreementEntity> = registerSymbol("Operation", "AgreementOperation.Delete");
}

export namespace AgreementPermission {
  export const ShowAgreementDownload : Basics.PermissionSymbol = registerSymbol("Permission", "AgreementPermission.ShowAgreementDownload");
}

export const AgreementState: EnumType<AgreementState> = new EnumType<AgreementState>("AgreementState");
export type AgreementState =
  "Draft" |
  "AcceptedByPrincipal" |
  "Active" |
  "Closed" |
  "Rejected";

export const AgreementTargetEntity: Type<AgreementTargetEntity> = new Type<AgreementTargetEntity>("AgreementTarget");
export interface AgreementTargetEntity extends Entities.Entity {
  Type: "AgreementTarget";
  agreement: Entities.Lite<AgreementEntity>;
  type: AgreementTargetType;
  deadline: string /*DateOnly*/;
  completed: boolean;
  text: string | null;
  order: number;
  certificate: Entities.Lite<Career.CertificateEntity> | null;
  training: Entities.Lite<Career.TrainingEntity> | null;
  skillLevels: Entities.MList<Career.SkillLevelEmbedded>;
}

export const AgreementTargetType: EnumType<AgreementTargetType> = new EnumType<AgreementTargetType>("AgreementTargetType");
export type AgreementTargetType =
  "Certificate" |
  "Training" |
  "Learning" |
  "Experience" |
  "Text";

export const GroupStepEmbedded: Type<GroupStepEmbedded> = new Type<GroupStepEmbedded>("GroupStepEmbedded");
export interface GroupStepEmbedded extends Entities.EmbeddedEntity {
  Type: "GroupStepEmbedded";
  skillGroup: Entities.Lite<Career.CareerSkillGroupEntity> | null;
  step: number;
}

export namespace RenewWordConverter {
  export const AsposeToPDF : Word.WordConverterSymbol = registerSymbol("WordConverter", "RenewWordConverter.AsposeToPDF");
}

