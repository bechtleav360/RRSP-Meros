import * as React from 'react'
import { CommentEntity, NewBoardEmbedded, NewOrderEmbedded, NewOrderPositionEmbedded, NewProjectModel } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, Binding, EntityStrip, EntityDetail, EntityCombo, EntityTable } from '@framework/Lines'
import { EntityTableController } from '@framework/Lines/EntityTable';
import { useForceUpdate } from '@framework/Hooks';

export default function NewOrder(p: { ctx: TypeContext<NewBoardEmbedded> }) {

  const forceUpdate = useForceUpdate();

  var ctx = p.ctx;
  return (
    <div>
      <h3>{p.ctx.niceName(a => a.columns)}</h3>
      <EntityTable ctx={ctx.subCtx(b => b.columns)} />
    </div>
  );
}
