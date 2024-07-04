import * as React from 'react'
import { AutoLine, EntityStrip, TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search';
import { BillableUserGroupEntity, BillingRuleEntity } from '../Meros.WorkLogs.Scripts';

export default function BillableUserGroup(p: { ctx: TypeContext<BillableUserGroupEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(w => w.name)} />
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

