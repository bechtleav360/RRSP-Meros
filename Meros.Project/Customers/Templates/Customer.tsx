import * as React from 'react'
import { ValueLine, EntityLine, EntityStrip, TypeContext } from '@framework/Lines'
import { SearchControl } from '@framework/Search';
import { CustomerEntity, CustomerGroupEntity } from '../Meros.Project.Customers';
import { OrderEntity, OrderPositionEntity } from '../../Orders/Meros.Project.Orders';

export default function Customer(p: { ctx: TypeContext<CustomerEntity> }) {
  var ctx = p.ctx;
  return (
    <div>
      <ValueLine ctx={ctx.subCtx(w => w.internalName)} />
      <ValueLine ctx={ctx.subCtx(w => w.nameForBilling)} />
      <ValueLine ctx={ctx.subCtx(w => w.fromSystemHouse)} />
      <EntityStrip ctx={ctx.subCtx(w => w.groups)}
        findOptions={{ queryName: CustomerGroupEntity, filterOptions: [{ token: CustomerGroupEntity.token(a => a.entity.isDummy), value: false }] }}
        filterRows={(ctxs: TypeContext<CustomerGroupEntity>[]) => ctxs.filter(ctx => !ctx.value.isDummy)} />
      {!ctx.value.isNew && <div>
        <h3>{OrderEntity.nicePluralName()}</h3>
        <SearchControl                    
          findOptions={{
            queryName: OrderEntity,
            filterOptions: [{ token: OrderEntity.token(a => a.customer), value: ctx.value }],
            columnOptionsMode: 'Add',
            columnOptions: [{ token: OrderEntity.token(o => o.entity).expression<OrderPositionEntity[]>("OrderPositions").separatedByCommaDistinct().append(op => op.responsible) }]
          }} />                                                                                          
      </div>
      }
    </div>
  );
}

