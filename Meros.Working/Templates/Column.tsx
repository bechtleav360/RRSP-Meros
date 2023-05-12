import * as React from 'react'
import { ColumnEntity, TaskEntity } from '../Meros.Working'
import { TypeContext, ValueLine, EntityLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'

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
