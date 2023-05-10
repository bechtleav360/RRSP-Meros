import * as React from 'react'
import { CommentEntity, NewOrderEmbedded, NewOrderPositionEmbedded, NewProjectModel } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, Binding, EntityStrip, EntityDetail, EntityCombo, EntityTable } from '@framework/Lines'
import { EntityTableController } from '@framework/Lines/EntityTable';
import { useForceUpdate } from '@framework/Hooks';

export default function NewOrder(p: { ctx: TypeContext<NewOrderEmbedded> }) {

  const forceUpdate = useForceUpdate();

  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(b => b.order)} create />
      <EntityTable ctx={ctx.subCtx(b => b.orderPositions)}
        columns={EntityTable.typedColumns<NewOrderPositionEmbedded>(
          [
            { property: a => a.role },
            { property: a => a.orderReference },
            { property: a => a.totalMaxTime },
            { property: a => a.pricePerHour },
            { property: a => a.createTaskAndRule, headerHtmlAttributes: { style: { minWidth: "160px" } } },
          ]
        )}
      />
    </div>
  );
}
