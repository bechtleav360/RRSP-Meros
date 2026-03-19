//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const DomainAssignedLabelByParentEntity: Type<DomainAssignedLabelByParentEntity> = new Type<DomainAssignedLabelByParentEntity>("DomainAssignedLabelByParent");
export interface DomainAssignedLabelByParentEntity extends Entities.Entity {
  Type: "DomainAssignedLabelByParent";
  parent: Entities.Lite<Project.IDomainEntity>;
  child: Entities.Lite<Project.IDomainEntity>;
  label: Entities.Lite<DomainLabelEntity>;
}

export namespace DomainAssignedLabelByParentOperation {
  export const AssignLabelByParent : Operations.ExecuteSymbol<Project.IDomainEntity> = registerSymbol("Operation", "DomainAssignedLabelByParentOperation.AssignLabelByParent");
  export const RemoveLabelByParent : Operations.ExecuteSymbol<Project.IDomainEntity> = registerSymbol("Operation", "DomainAssignedLabelByParentOperation.RemoveLabelByParent");
}

export const DomainAssignedLabelEntity: Type<DomainAssignedLabelEntity> = new Type<DomainAssignedLabelEntity>("DomainAssignedLabel");
export interface DomainAssignedLabelEntity extends Entities.Entity {
  Type: "DomainAssignedLabel";
  domain: Entities.Lite<Project.IDomainEntity>;
  label: Entities.Lite<DomainLabelEntity>;
}

export namespace DomainAssignedLabelOperation {
  export const Save : Operations.ExecuteSymbol<DomainAssignedLabelEntity> = registerSymbol("Operation", "DomainAssignedLabelOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainAssignedLabelEntity> = registerSymbol("Operation", "DomainAssignedLabelOperation.Delete");
  export const AssignLabel : Operations.ExecuteSymbol<Project.IDomainEntity> = registerSymbol("Operation", "DomainAssignedLabelOperation.AssignLabel");
  export const RemoveLabel : Operations.ExecuteSymbol<Project.IDomainEntity> = registerSymbol("Operation", "DomainAssignedLabelOperation.RemoveLabel");
}

export const DomainLabelEntity: Type<DomainLabelEntity> = new Type<DomainLabelEntity>("DomainLabel");
export interface DomainLabelEntity extends Entities.Entity {
  Type: "DomainLabel";
  name: string;
  color: string | null;
}

export const DomainLabelLiteModel: Type<DomainLabelLiteModel> = new Type<DomainLabelLiteModel>("DomainLabelLiteModel");
export interface DomainLabelLiteModel extends Entities.ModelEntity {
  Type: "DomainLabelLiteModel";
  name: string;
  color: string | null;
}

export namespace DomainLabelMessage {
  export const ParentDomainIsNotSet: MessageKey = new MessageKey("DomainLabelMessage", "ParentDomainIsNotSet");
  export const SelectLabel: MessageKey = new MessageKey("DomainLabelMessage", "SelectLabel");
  export const SelectLabelToRemoveFrom0: MessageKey = new MessageKey("DomainLabelMessage", "SelectLabelToRemoveFrom0");
  export const NoAssignedParentLabels: MessageKey = new MessageKey("DomainLabelMessage", "NoAssignedParentLabels");
  export const ParentLabels: MessageKey = new MessageKey("DomainLabelMessage", "ParentLabels");
  export const NoAssignedLabels: MessageKey = new MessageKey("DomainLabelMessage", "NoAssignedLabels");
  export const LabelsByParents: MessageKey = new MessageKey("DomainLabelMessage", "LabelsByParents");
  export const Labels: MessageKey = new MessageKey("DomainLabelMessage", "Labels");
  export const AllLabels: MessageKey = new MessageKey("DomainLabelMessage", "AllLabels");
  export const LabelsToolTip: MessageKey = new MessageKey("DomainLabelMessage", "LabelsToolTip");
}

export namespace DomainLabelOperation {
  export const Save : Operations.ExecuteSymbol<DomainLabelEntity> = registerSymbol("Operation", "DomainLabelOperation.Save");
  export const Delete : Operations.DeleteSymbol<DomainLabelEntity> = registerSymbol("Operation", "DomainLabelOperation.Delete");
}

