import { Type } from '../../../Framework/Signum/React/Reflection';
import * as Entities from '../../../Framework/Signum/React/Signum.Entities';
import * as Operations from '../../../Framework/Signum/React/Signum.Operations';
import * as Project from '../Meros.Project';
export declare const CustomerEntity: Type<CustomerEntity>;
export interface CustomerEntity extends Entities.Entity {
    Type: "Customer";
    internalName: string;
    nameForBilling: string | null;
    fromSystemHouse: string | null;
    groups: Entities.MList<CustomerGroupEntity>;
}
export declare const CustomerGroupEntity: Type<CustomerGroupEntity>;
export interface CustomerGroupEntity extends Entities.Entity {
    Type: "CustomerGroup";
    name: string;
    isDummy: boolean;
}
export declare namespace CustomerGroupOperation {
    const Save: Operations.ExecuteSymbol<CustomerGroupEntity>;
    const Delete: Operations.DeleteSymbol<CustomerGroupEntity>;
}
export declare namespace CustomerOperation {
    const Save: Operations.ExecuteSymbol<CustomerEntity>;
    const SetOrderPositionResponsible: Operations.ExecuteSymbol<CustomerEntity>;
    const Delete: Operations.DeleteSymbol<CustomerEntity>;
    const DeleteWithAlternative: Operations.DeleteSymbol<CustomerEntity>;
}
export declare const CustomerProjectEntity: Type<CustomerProjectEntity>;
export interface CustomerProjectEntity extends Entities.Entity {
    Type: "CustomerProject";
    customer: Entities.Lite<CustomerEntity>;
    project: Entities.Lite<Project.ProjectEntity>;
}
//# sourceMappingURL=Meros.Project.Customers.d.ts.map