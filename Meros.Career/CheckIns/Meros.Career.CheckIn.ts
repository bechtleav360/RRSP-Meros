//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../../Framework/Extensions/Signum.Files/Signum.Files'


export const CheckInEntity: Type<CheckInEntity> = new Type<CheckInEntity>("CheckIn");
export interface CheckInEntity extends Entities.Entity {
  Type: "CheckIn";
  user: Entities.Lite<Authorization.UserEntity>;
  agreedOn: string /*DateOnly*/;
  type: CheckInType;
  title: string;
  text: string;
  attachments: Entities.MList<Files.FilePathEmbedded>;
}

export namespace CheckInFileType {
  export const CheckInAttachment : Files.FileTypeSymbol = registerSymbol("FileType", "CheckInFileType.CheckInAttachment");
}

export namespace CheckInOperation {
  export const Save : Operations.ExecuteSymbol<CheckInEntity> = registerSymbol("Operation", "CheckInOperation.Save");
  export const Delete : Operations.DeleteSymbol<CheckInEntity> = registerSymbol("Operation", "CheckInOperation.Delete");
}

export const CheckInType: EnumType<CheckInType> = new EnumType<CheckInType>("CheckInType");
export type CheckInType =
  "Feedback" |
  "InternalNotes";

