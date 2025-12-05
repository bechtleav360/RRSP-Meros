//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../../Meros.Project/Meros.Project'


export const PortfolioRelationshipEntity: Type<PortfolioRelationshipEntity> = new Type<PortfolioRelationshipEntity>("PortfolioRelationship");
export interface PortfolioRelationshipEntity extends Entities.Entity {
  Type: "PortfolioRelationship";
  source: Entities.Lite<Project.IDomainEntity>;
  target: Entities.Lite<Project.IDomainEntity>;
  type: PortfolioRelationshipType;
  description: string | null;
}

export namespace PortfolioRelationshipOperation {
  export const Save : Operations.ExecuteSymbol<PortfolioRelationshipEntity> = registerSymbol("Operation", "PortfolioRelationshipOperation.Save");
  export const Delete : Operations.DeleteSymbol<PortfolioRelationshipEntity> = registerSymbol("Operation", "PortfolioRelationshipOperation.Delete");
}

export const PortfolioRelationshipType: EnumType<PortfolioRelationshipType> = new EnumType<PortfolioRelationshipType>("PortfolioRelationshipType");
export type PortfolioRelationshipType =
  "Dependency" |
  "Synergy" |
  "Risk" |
  "Chance";

