//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project'
import * as Portfolio from '../Portfolio/Meros.Project.Portfolio'
import * as Authorization from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Dashboard from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'


export const ProgramEntity: Type<ProgramEntity> = new Type<ProgramEntity>("Program");
export interface ProgramEntity extends Entities.Entity, Project.IDomainEntity {
  Type: "Program";
  name: string;
  manager: Entities.Lite<Authorization.UserEntity> | null;
  state: Project.DomainState;
  phase: Project.ProjectPhase | null;
  plannedStartDate: string /*DateOnly*/ | null;
  plannedEndDate: string /*DateOnly*/ | null;
  portfolio: Entities.Lite<Portfolio.PortfolioEntity> | null;
  averageDailyRate: number;
  defaultDashboard: Entities.Lite<Dashboard.DashboardEntity> | null;
}

export namespace ProgramMessage {
  export const ActivePrograms: MessageKey = new MessageKey("ProgramMessage", "ActivePrograms");
  export const CannotArchive0BecauseItHasActiveProjects: MessageKey = new MessageKey("ProgramMessage", "CannotArchive0BecauseItHasActiveProjects");
}

export namespace ProgramOperation {
  export const Create : Operations.ConstructSymbol_Simple<ProgramEntity> = registerSymbol("Operation", "ProgramOperation.Create");
  export const Archive : Operations.ExecuteSymbol<ProgramEntity> = registerSymbol("Operation", "ProgramOperation.Archive");
  export const Reactivate : Operations.ExecuteSymbol<ProgramEntity> = registerSymbol("Operation", "ProgramOperation.Reactivate");
  export const Save : Operations.ExecuteSymbol<ProgramEntity> = registerSymbol("Operation", "ProgramOperation.Save");
  export const DetachFromParent : Operations.ExecuteSymbol<ProgramEntity> = registerSymbol("Operation", "ProgramOperation.DetachFromParent");
  export const Delete : Operations.DeleteSymbol<ProgramEntity> = registerSymbol("Operation", "ProgramOperation.Delete");
}

