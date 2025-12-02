//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../../Framework/Signum/React/Reflection'
import * as Entities from '../../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project'


export const CustomerDomainEntity: Type<CustomerDomainEntity> = new Type<CustomerDomainEntity>("CustomerDomain");
export interface CustomerDomainEntity extends Entities.Entity {
  Type: "CustomerDomain";
  customer: Entities.Lite<CustomerEntity>;
  domain: Entities.Lite<Project.IDomainEntity>;
}

export const CustomerEntity: Type<CustomerEntity> = new Type<CustomerEntity>("Customer");
export interface CustomerEntity extends Entities.Entity {
  Type: "Customer";
  internalName: string;
  nameForBilling: string | null;
  fromSystemHouse: string | null;
  groups: Entities.MList<CustomerGroupEntity>;
}

export const CustomerGroupEntity: Type<CustomerGroupEntity> = new Type<CustomerGroupEntity>("CustomerGroup");
export interface CustomerGroupEntity extends Entities.Entity {
  Type: "CustomerGroup";
  name: string;
  isDummy: boolean;
}

export namespace CustomerGroupOperation {
  export const Save : Operations.ExecuteSymbol<CustomerGroupEntity> = registerSymbol("Operation", "CustomerGroupOperation.Save");
  export const Delete : Operations.DeleteSymbol<CustomerGroupEntity> = registerSymbol("Operation", "CustomerGroupOperation.Delete");
}

export namespace CustomerOperation {
  export const Save : Operations.ExecuteSymbol<CustomerEntity> = registerSymbol("Operation", "CustomerOperation.Save");
  export const SetOrderPositionResponsible : Operations.ExecuteSymbol<CustomerEntity> = registerSymbol("Operation", "CustomerOperation.SetOrderPositionResponsible");
  export const Delete : Operations.DeleteSymbol<CustomerEntity> = registerSymbol("Operation", "CustomerOperation.Delete");
  export const DeleteWithAlternative : Operations.DeleteSymbol<CustomerEntity> = registerSymbol("Operation", "CustomerOperation.DeleteWithAlternative");
}

