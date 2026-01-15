import * as React from 'react'
import { BoardEntity, ColumnEntity, TaskState } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup, EnumLine } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode } from '@framework/Search'
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import Task from './Task';

export default function Board(p: { ctx: TypeContext<BoardEntity> }): React.JSX.Element {

  var ctx = p.ctx;
  const validTaskStates = TaskState.values().filter(state =>
    state !== "ArchivedDone" && state !== "Rejected"
  );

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
          template: (ctx) => <EnumLine ctx={ctx.subCtx(c => c.taskState)} optionItems={validTaskStates} />  
        },
        {
          property: c => c.archiveTasksOlderThan,
          headerHtmlAttributes: { style: { width: '30%' } }
        }
      ]} />
    </div>
  );
}
