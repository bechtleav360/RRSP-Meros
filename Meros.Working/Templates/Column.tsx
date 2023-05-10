import * as React from 'react'
import { WorkLogEntity, ColumnEntity, TaskEntity } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode, SearchValueLine } from '@framework/Search'

export default function Column(p: { ctx: TypeContext<ColumnEntity> }) {

  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.project)} readOnly />
      <ValueLine ctx={ctx.subCtx(w => w.name)} />
      <ValueLine ctx={ctx.subCtx(w => w.archiveTasksOlderThan)} />
      <ValueLine ctx={ctx.subCtx(w => w.assignedToMandatory)} />
      <EntityLine ctx={ctx.subCtx(w => w.automaticallyAssignTo)} />
      {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
        queryName: TaskEntity,
        filterOptions: [{ token: TaskEntity.token(a => a.entity.column), value: ctx.value}]
      }} />}
    </div>
  );
}
