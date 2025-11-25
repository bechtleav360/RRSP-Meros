//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const RasciFilterModel: Type<RasciFilterModel> = new Type<RasciFilterModel>("RasciFilterModel");
export interface RasciFilterModel extends Entities.ModelEntity {
  Type: "RasciFilterModel";
  task: string | null;
  role: string | null;
}

export const RASCIMatrixEntity: Type<RASCIMatrixEntity> = new Type<RASCIMatrixEntity>("RASCIMatrix");
export interface RASCIMatrixEntity extends Entities.Entity {
  Type: "RASCIMatrix";
  domain: Entities.Lite<Project.IDomainEntity>;
  name: string;
  roles: Entities.MList<RASCIRoleEntity>;
  tasks: Entities.MList<RASCIMatrixTaskEntity>;
}

export namespace RASCIMatrixOperation {
  export const CreateFromTemplate : Operations.ConstructSymbol_From<RASCIMatrixEntity, RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixOperation.CreateFromTemplate");
  export const Save : Operations.ExecuteSymbol<RASCIMatrixEntity> = registerSymbol("Operation", "RASCIMatrixOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixEntity> = registerSymbol("Operation", "RASCIMatrixOperation.Delete");
}

export const RASCIMatrixTaskEntity: Type<RASCIMatrixTaskEntity> = new Type<RASCIMatrixTaskEntity>("RASCIMatrixTask");
export interface RASCIMatrixTaskEntity extends Entities.Entity {
  Type: "RASCIMatrixTask";
  parent: Entities.Lite<RASCIMatrixEntity> | null;
  order: number;
  task: string;
  description: string | null;
  isHeader: boolean;
  roles: Entities.MList<RASCIMatrixTaskRoleEmbedded>;
}

export namespace RASCIMatrixTaskOperation {
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTaskEntity> = registerSymbol("Operation", "RASCIMatrixTaskOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTaskEntity> = registerSymbol("Operation", "RASCIMatrixTaskOperation.Delete");
}

export const RASCIMatrixTaskRoleEmbedded: Type<RASCIMatrixTaskRoleEmbedded> = new Type<RASCIMatrixTaskRoleEmbedded>("RASCIMatrixTaskRoleEmbedded");
export interface RASCIMatrixTaskRoleEmbedded extends Entities.EmbeddedEntity {
  Type: "RASCIMatrixTaskRoleEmbedded";
  role: RASCIRoleEntity;
  rASCI: string;
}

export const RASCIMatrixTemplateEntity: Type<RASCIMatrixTemplateEntity> = new Type<RASCIMatrixTemplateEntity>("RASCIMatrixTemplate");
export interface RASCIMatrixTemplateEntity extends Entities.Entity {
  Type: "RASCIMatrixTemplate";
  name: string;
  roles: Entities.MList<RASCIRoleEntity>;
  tasks: Entities.MList<RASCIMatrixTemplateTaskEntity>;
}

export namespace RASCIMatrixTemplateOperation {
  export const Clone : Operations.ConstructSymbol_From<RASCIMatrixTemplateEntity, RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Clone");
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTemplateEntity> = registerSymbol("Operation", "RASCIMatrixTemplateOperation.Delete");
}

export const RASCIMatrixTemplateTaskEntity: Type<RASCIMatrixTemplateTaskEntity> = new Type<RASCIMatrixTemplateTaskEntity>("RASCIMatrixTemplateTask");
export interface RASCIMatrixTemplateTaskEntity extends Entities.Entity {
  Type: "RASCIMatrixTemplateTask";
  parent: Entities.Lite<RASCIMatrixTemplateEntity> | null;
  order: number;
  task: string;
  description: string | null;
  isHeader: boolean;
  roles: Entities.MList<RASCIMatrixTaskRoleEmbedded>;
}

export namespace RASCIMatrixTemplateTaskOperation {
  export const Save : Operations.ExecuteSymbol<RASCIMatrixTemplateTaskEntity> = registerSymbol("Operation", "RASCIMatrixTemplateTaskOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIMatrixTemplateTaskEntity> = registerSymbol("Operation", "RASCIMatrixTemplateTaskOperation.Delete");
}

export namespace RasciMessage {
  export const RASCITemplate: MessageKey = new MessageKey("RasciMessage", "RASCITemplate");
  export const ConfigRoles: MessageKey = new MessageKey("RasciMessage", "ConfigRoles");
  export const PleaseSelectRequiredRoles: MessageKey = new MessageKey("RasciMessage", "PleaseSelectRequiredRoles");
  export const Filters: MessageKey = new MessageKey("RasciMessage", "Filters");
  export const ApplyFilter: MessageKey = new MessageKey("RasciMessage", "ApplyFilter");
}

export const RASCIRoleEntity: Type<RASCIRoleEntity> = new Type<RASCIRoleEntity>("RASCIRole");
export interface RASCIRoleEntity extends Entities.Entity {
  Type: "RASCIRole";
  domain: Entities.Lite<Project.IDomainEntity> | null;
  name: string;
  assignedTo: Entities.MList<Entities.Entity>;
}

export namespace RASCIRoleOperation {
  export const Save : Operations.ExecuteSymbol<RASCIRoleEntity> = registerSymbol("Operation", "RASCIRoleOperation.Save");
  export const Delete : Operations.DeleteSymbol<RASCIRoleEntity> = registerSymbol("Operation", "RASCIRoleOperation.Delete");
}

