import * as React from 'react'
import { AutoLine, EntityLine, EntityStrip, TypeContext } from '@framework/Lines'
import { SearchControl } from '@framework/Search';
import { CustomerEntity, CustomerGroupEntity } from '../Meros.Project.Customers';
import { OrderPositionEntity, OrderProjectEntity } from '../../Orders/Meros.Project.Orders';

export default function Customer(p: { ctx: TypeContext<CustomerEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(w => w.internalName)} />
      <AutoLine ctx={ctx.subCtx(w => w.nameForBilling)} />
      <AutoLine ctx={ctx.subCtx(w => w.fromSystemHouse)} />
      <EntityStrip ctx={ctx.subCtx(w => w.groups)}
        findOptions={{ queryName: CustomerGroupEntity, filterOptions: [{ token: CustomerGroupEntity.token(a => a.entity.isDummy), value: false }] }}
        filterRows={(ctxs: TypeContext<CustomerGroupEntity>[]) => ctxs.filter(ctx => !ctx.value.isDummy)} />
      {!ctx.value.isNew && <div>
        <h3>{OrderProjectEntity.nicePluralName()}</h3>
        <SearchControl                    
          findOptions={{
            queryName: OrderProjectEntity,
            filterOptions: [{ token: OrderProjectEntity.token(a => a.customer), value: ctx.value }],
            columnOptionsMode: 'Add',
            columnOptions: [{ token: OrderProjectEntity.token(o => o.entity).expression<OrderPositionEntity[]>("OrderPositions").separatedByCommaDistinct().append(op => op.responsible) }]
          }} />                                                                                          
      </div>
      }
    </div>
  );
}

