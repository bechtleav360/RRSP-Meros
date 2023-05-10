import * as React from 'react'
import { OrderEntity, OrderPositionEntity, OrderMessage, OrderTimeCategoryEntity, CustomerEntity, CustomerGroupEntity, BillableUserGroupEntity, BillingRuleEntity } from '../Agile360.Billing'
import { ValueLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, TypeContext, RenderEntity, EntityTable } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { toLite } from '@framework/Signum.Entities';
import { useForceUpdate } from '@framework/Hooks';
import { LabelEntity } from '../../Working/Agile360.Working';

export default function BillableUserGroup(p: { ctx: TypeContext<BillableUserGroupEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(w => w.name)} />
          <EntityStrip ctx={ctx.subCtx(w => w.users)} vertical />
        </div>
        <div className="col-sm-6">
          {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
            queryName: BillingRuleEntity,
            filterOptions: [{ token: BillingRuleEntity.token(a => a.ifUserGroup), value: ctx.value }]
          }} />}
        </div>
      </div>

     
    </div>
  );
}

