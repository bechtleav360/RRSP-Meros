//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const NewItemPosition: EnumType<NewItemPosition> = new EnumType<NewItemPosition>("NewItemPosition");
export type NewItemPosition =
  "SiblingBefore" |
  "SiblingAfter" |
  "Child";

export const WBSItemEntity: Type<WBSItemEntity> = new Type<WBSItemEntity>("WBSItem");
export interface WBSItemEntity extends Entities.Entity {
  Type: "WBSItem";
  project: Entities.Lite<Project.ProjectEntity>;
  code: string | null;
  deliveryItem: string;
  description: string | null;
  estimate: number | null;
  uncertainty: number | null;
  skillOrArea: string | null;
  isRoadmap: boolean;
  isEpic: boolean;
  isBookable: boolean;
  parent: Entities.Lite<WBSItemEntity> | null;
}

export module WBSItemOperation {
  export const Save : Operations.ExecuteSymbol<WBSItemEntity> = registerSymbol("Operation", "WBSItemOperation.Save");
  export const Delete : Operations.DeleteSymbol<WBSItemEntity> = registerSymbol("Operation", "WBSItemOperation.Delete");
}

export module WBSMessage {
  export const WorkBreakdownStructure: MessageKey = new MessageKey("WBSMessage", "WorkBreakdownStructure");
  export const Code: MessageKey = new MessageKey("WBSMessage", "Code");
  export const TableEditor: MessageKey = new MessageKey("WBSMessage", "TableEditor");
  export const VisualEditor: MessageKey = new MessageKey("WBSMessage", "VisualEditor");
  export const Save: MessageKey = new MessageKey("WBSMessage", "Save");
  export const Delete: MessageKey = new MessageKey("WBSMessage", "Delete");
  export const PleaseConfirmYouWantToDeleteNode0WithAllSubNodes: MessageKey = new MessageKey("WBSMessage", "PleaseConfirmYouWantToDeleteNode0WithAllSubNodes");
}

export const WBSModel: Type<WBSModel> = new Type<WBSModel>("WBSModel");
export interface WBSModel extends Entities.ModelEntity {
  Type: "WBSModel";
  project: Entities.Lite<Project.ProjectEntity>;
  wBSItems: Entities.MList<WBSItemEntity>;
}

