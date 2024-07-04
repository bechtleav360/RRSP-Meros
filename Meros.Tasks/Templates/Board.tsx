import * as React from 'react'
import { BoardEntity, ColumnEntity } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode } from '@framework/Search'

export default function Board(p: { ctx: TypeContext<BoardEntity> }): React.JSX.Element {

  var ctx = p.ctx;
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(b => b.name)} />
      <AutoLine ctx={ctx.subCtx(b => b.state)} readOnly />
      <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly />
      <EntityStrip ctx={ctx.subCtx(b => b.columns)}
        findOptions={{ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(a => a.project), value: ctx.value.project }]}}
      />
    </div>
  );
}
