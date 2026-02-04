//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Project from '../../Meros.Project/Meros.Project'
import * as Tasks from '../../Meros.Tasks/Meros.Tasks'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Alerts from '../../../Framework/Extensions/Signum.Alerts/Signum.Alerts'


export const AbsenceOverviewModel: Type<AbsenceOverviewModel> = new Type<AbsenceOverviewModel>("AbsenceOverviewModel");
export interface AbsenceOverviewModel extends Entities.ModelEntity {
  Type: "AbsenceOverviewModel";
  user: Entities.Lite<Authorization.UserEntity> | null;
  userGroup: Entities.Lite<Project.PlanningGroupEntity> | null;
  project: Entities.Lite<Project.ProjectEntity> | null;
  organizationalUnit: Project.OrganizationalUnitEntity | null;
  practice: Entities.Lite<Project.PracticeEntity> | null;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
}

export namespace AbsenceTimeAlert {
  export const AbsenceTimeCreated : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AbsenceTimeAlert.AbsenceTimeCreated");
  export const AbsenceTimeDeleted : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "AbsenceTimeAlert.AbsenceTimeDeleted");
}

export namespace AbsenceTimeAlertMessage {
  export const _0IsAbsenceFrom1To2: MessageKey = new MessageKey("AbsenceTimeAlertMessage", "_0IsAbsenceFrom1To2");
  export const _0DeletedTheAbsenceFrom1To2: MessageKey = new MessageKey("AbsenceTimeAlertMessage", "_0DeletedTheAbsenceFrom1To2");
}

export const AbsenceTimeEmailModel: Type<AbsenceTimeEmailModel> = new Type<AbsenceTimeEmailModel>("AbsenceTimeEmailModel");
export interface AbsenceTimeEmailModel extends Entities.ModelEntity {
  Type: "AbsenceTimeEmailModel";
  user: Entities.Lite<Authorization.UserEntity>;
  additionalRecipients: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  endDate: string /*DateOnly*/;
  attachment: Files.FileEntity | null;
  additionalNote: string | null;
  accessToken: string;
}

export const AbsenceTimeEntity: Type<AbsenceTimeEntity> = new Type<AbsenceTimeEntity>("AbsenceTime");
export interface AbsenceTimeEntity extends Entities.Entity {
  Type: "AbsenceTime";
  user: Entities.Lite<Authorization.UserEntity>;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  type: AbsenceTimeType | null;
  state: AbsenceTimeState;
  hRSupervisor: Entities.Lite<Authorization.UserEntity> | null;
  additionalRecipients: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  emailSentAt: string /*DateTime*/ | null;
  isHalfDay: boolean;
  halfDay: HalfDayType | null;
  task: Entities.Lite<Tasks.TaskEntity> | null;
  comment: string | null;
}

export namespace AbsenceTimeMessage {
  export const IsOverlappingWithOtherAbsenceTime: MessageKey = new MessageKey("AbsenceTimeMessage", "IsOverlappingWithOtherAbsenceTime");
  export const AbsenceEmailRequiredDataIsNotSet: MessageKey = new MessageKey("AbsenceTimeMessage", "AbsenceEmailRequiredDataIsNotSet");
  export const Today: MessageKey = new MessageKey("AbsenceTimeMessage", "Today");
  export const _0Days: MessageKey = new MessageKey("AbsenceTimeMessage", "_0Days");
  export const IllnessIsNotChecked: MessageKey = new MessageKey("AbsenceTimeMessage", "IllnessIsNotChecked");
  export const AbsenceEmailAddressIsNotConfigured: MessageKey = new MessageKey("AbsenceTimeMessage", "AbsenceEmailAddressIsNotConfigured");
  export const HRSupervisorEmailIsNotConfigured: MessageKey = new MessageKey("AbsenceTimeMessage", "HRSupervisorEmailIsNotConfigured");
  export const DefaultEmailRecipients: MessageKey = new MessageKey("AbsenceTimeMessage", "DefaultEmailRecipients");
  export const InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription: MessageKey = new MessageKey("AbsenceTimeMessage", "InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription");
  export const HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual: MessageKey = new MessageKey("AbsenceTimeMessage", "HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual");
  export const HalfDayTypeIsNotSelected: MessageKey = new MessageKey("AbsenceTimeMessage", "HalfDayTypeIsNotSelected");
  export const ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC: MessageKey = new MessageKey("AbsenceTimeMessage", "ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC");
  export const AbsenceTimeTaskIsNotConfigured: MessageKey = new MessageKey("AbsenceTimeMessage", "AbsenceTimeTaskIsNotConfigured");
  export const WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory: MessageKey = new MessageKey("AbsenceTimeMessage", "WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory");
  export const SelectedTaskIsNotBookableForAbsenceTime: MessageKey = new MessageKey("AbsenceTimeMessage", "SelectedTaskIsNotBookableForAbsenceTime");
  export const Present: MessageKey = new MessageKey("AbsenceTimeMessage", "Present");
  export const Previous: MessageKey = new MessageKey("AbsenceTimeMessage", "Previous");
  export const Next: MessageKey = new MessageKey("AbsenceTimeMessage", "Next");
}

export namespace AbsenceTimeOperation {
  export const Create : Operations.ConstructSymbol_Simple<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Create");
  export const Save : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Save");
  export const SendEmail : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.SendEmail");
  export const Delete : Operations.ExecuteSymbol<AbsenceTimeEntity> = registerSymbol("Operation", "AbsenceTimeOperation.Delete");
}

export const AbsenceTimeState: EnumType<AbsenceTimeState> = new EnumType<AbsenceTimeState>("AbsenceTimeState");
export type AbsenceTimeState =
  "New" |
  "Saved" |
  "Sent" |
  "Deleted";

export const AbsenceTimeType: EnumType<AbsenceTimeType> = new EnumType<AbsenceTimeType>("AbsenceTimeType");
export type AbsenceTimeType =
  "Vacation" |
  "Illness" |
  "Other";

export const HalfDayType: EnumType<HalfDayType> = new EnumType<HalfDayType>("HalfDayType");
export type HalfDayType =
  "Morning" |
  "Afternoon";

export const TaskAbsenceMixin: Type<TaskAbsenceMixin> = new Type<TaskAbsenceMixin>("TaskAbsenceMixin");
export interface TaskAbsenceMixin extends Entities.MixinEntity {
  Type: "TaskAbsenceMixin";
  isBookableAsAbsenceTime: boolean;
}

