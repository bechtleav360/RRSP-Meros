import * as React from 'react'
import { BoardEntity, ColumnEntity } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode } from '@framework/Search'
import { Constructor } from '../../../Framework/Signum/React/Constructor';

export default function Board(p: { ctx: TypeContext<BoardEntity> }): React.JSX.Element {

  var ctx = p.ctx;
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(b => b.name)} />
      <AutoLine ctx={ctx.subCtx(b => b.state)} readOnly />
      <EntityLine ctx={ctx.subCtx(b => b.domain)} readOnly />
      <EntityTable ctx={ctx.subCtx(b => b.columns)} view find={false} create columns={[
        {
          property: c => c.name,
        },
        {
          property: c => c.taskState,
        },
        {
          property: c => c.archiveTasksOlderThan,
          headerHtmlAttributes: { style: { width: '30%' } }
        }
      ]} />
    </div>
  );
}
