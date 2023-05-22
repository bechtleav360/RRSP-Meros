import * as React from 'react'
import { ValueLine, EntityLine, TypeContext } from '@framework/Lines'
import { useInDB } from '@framework/Finder';
import { BillingDocumentEntity, ResourceLedgerEntity } from '../Meros.WorkLogs.Documents';
import { OrderPositionEntity } from '../../../Meros.Project/Orders/Meros.Project.Orders';

export default function ResourceLedger(p: { ctx: TypeContext<ResourceLedgerEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 3 });
  var order = useInDB(ctx.value.billingDocument, BillingDocumentEntity.token(bd => bd.order));

  return (
    <div className="row">
      <div className="col-sm-6">
        <EntityLine ctx={ctx.subCtx(w => w.user)} readOnly />
        <EntityLine ctx={ctx.subCtx(w => w.billingDocument)} readOnly />
        {order && <EntityLine ctx={ctx.subCtx(w => w.orderPosition)} findOptions={{
          queryName: OrderPositionEntity,
          filterOptions: [{token: OrderPositionEntity.token(op => op.order), value: order}]
        }} />}
      </div>
      <div className="col-sm-6">
        <ValueLine ctx={ctx.subCtx(w => w.date)} />
        <EntityLine ctx={ctx.subCtx(w => w.targetResource)} />
        <ValueLine ctx={ctx.subCtx(w => w.totalHours)} readOnly={!ctx.value.isNew} />
      </div>
    </div>
  );
}

