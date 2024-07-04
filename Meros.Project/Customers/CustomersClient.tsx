import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { CustomerEntity, CustomerOperation } from './Meros.Project.Customers';
import { Finder } from '@framework/Finder'
import SelectorModal from '@framework/SelectorModal';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';

export namespace CustomersClient {
  
  export function start(): void {
  
    Navigator.addSettings(new EntitySettings(CustomerEntity, t => import('./Templates/Customer')));
  
    Operations.addSettings(new EntityOperationSettings(CustomerOperation.DeleteWithAlternative, {
      commonOnClick: async oc => {
        var alternaive = await Finder.find({
          queryName: CustomerEntity,
          includeDefaultFilters: false,
          filterOptions: [
            { token: CustomerEntity.token(a => a.internalName), operation: "Contains", value: (await oc.getEntity()).internalName, pinned: { splitValue: true, active: "WhenHasValue" } },
            { token: CustomerEntity.token(a => a.entity), value: oc.getLite(), operation: "DistinctTo", frozen: true },
          ]
        });
        if (alternaive != null)
          await oc.defaultClick(alternaive);
      }
    }));
  
    Operations.addSettings(new EntityOperationSettings(CustomerOperation.SetOrderPositionResponsible, {
      commonOnClick: async oc => {
        var user = await Finder.find({
          queryName: UserEntity,
          includeDefaultFilters: true,
        });
        if (user != null)
          await oc.defaultClick(user);
      }
    }));
  }
}
