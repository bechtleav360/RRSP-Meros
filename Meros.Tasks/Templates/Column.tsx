import * as React from 'react'
import { ColumnEntity, TaskEntity } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'

export default function Column(p: { ctx: TypeContext<ColumnEntity> }): React.JSX.Element {

  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.project)} readOnly />
      <AutoLine ctx={ctx.subCtx(w => w.name)} />
      <AutoLine ctx={ctx.subCtx(w => w.archiveTasksOlderThan)} />
      <AutoLine ctx={ctx.subCtx(w => w.assignedToMandatory)} />
      <EntityLine ctx={ctx.subCtx(w => w.automaticallyAssignTo)} />
      {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
        queryName: TaskEntity,
        filterOptions: [{ token: TaskEntity.token(a => a.entity.column), value: ctx.value}]
      }} />}
    </div>
  );
}
