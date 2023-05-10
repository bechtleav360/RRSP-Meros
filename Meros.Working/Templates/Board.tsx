import * as React from 'react'
import { BoardEntity, ColumnEntity } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode } from '@framework/Search'

export default function Board(p: { ctx: TypeContext<BoardEntity> }) {

  var ctx = p.ctx;
  return (
    <div>
      <ValueLine ctx={ctx.subCtx(b => b.name)} />
      <ValueLine ctx={ctx.subCtx(b => b.state)} readOnly />
      <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly />
      <EntityStrip ctx={ctx.subCtx(b => b.columns)}
        findOptions={{ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(a => a.project), value: ctx.value.project }]}}
      />
    </div>
  );
}
