//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'


export const HistoricalAgreementEntity: Type<HistoricalAgreementEntity> = new Type<HistoricalAgreementEntity>("HistoricalAgreement");
export interface HistoricalAgreementEntity extends Entities.Entity {
  Type: "HistoricalAgreement";
  user: Entities.Lite<Authorization.UserEntity>;
  agreedOn: string /*DateOnly*/;
  principal: Entities.Lite<Authorization.UserEntity> | null;
  document: Files.FilePathEmbedded | null;
}

export namespace HistoricalAgreementFileType {
  export const DocumentFileType : Files.FileTypeSymbol = registerSymbol("FileType", "HistoricalAgreementFileType.DocumentFileType");
}

export namespace HistoricalAgreementOperation {
  export const Save : Operations.ExecuteSymbol<HistoricalAgreementEntity> = registerSymbol("Operation", "HistoricalAgreementOperation.Save");
  export const Delete : Operations.DeleteSymbol<HistoricalAgreementEntity> = registerSymbol("Operation", "HistoricalAgreementOperation.Delete");
}

