//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


export const ProtocolEntity: Type<ProtocolEntity> = new Type<ProtocolEntity>("Protocol");
export interface ProtocolEntity extends Entities.Entity {
  Type: "Protocol";
  user: Entities.Lite<Authorization.UserEntity>;
  date: string /*DateOnly*/;
  type: ProtocolType;
  title: string;
  text: string;
}

export module ProtocolOperation {
  export const Save : Operations.ExecuteSymbol<ProtocolEntity> = registerSymbol("Operation", "ProtocolOperation.Save");
  export const Delete : Operations.DeleteSymbol<ProtocolEntity> = registerSymbol("Operation", "ProtocolOperation.Delete");
}

export const ProtocolType: EnumType<ProtocolType> = new EnumType<ProtocolType>("ProtocolType");
export type ProtocolType =
  "Feedback" |
  "InternalNotes";

