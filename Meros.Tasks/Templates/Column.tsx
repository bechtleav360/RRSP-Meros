import * as React from 'react'
import { BoardEntity, ColumnEntity, TaskEntity, TaskState } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine, CheckboxLine, EnumLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { Finder } from '../../../Framework/Signum/React/Finder'

export default function Column(p: { ctx: TypeContext<ColumnEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const domain = Finder.useInDB(ctx.value.board, BoardEntity.token(b => b.domain), [ctx.value]);

  const validTaskStates = TaskState.values().filter(state =>
    state !== "ArchivedDone" && state !== "Rejected"
  );

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(w => w.board)} readOnly />
          <AutoLine ctx={ctx.subCtx(w => w.name)} />
          <EnumLine ctx={ctx.subCtx(w => w.taskState)} optionItems={validTaskStates} />
          {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
            queryName: TaskEntity,
            filterOptions: [{ token: TaskEntity.token(a => a.entity.column), value: ctx.value }]
          }} />}
          {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
            queryName: TaskEntity,
            filterOptions: [{ token: TaskEntity.token(a => a.entity.column), value: ctx.value }]
          }} />}
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(w => w.archiveTasksOlderThan)} />
          <EntityLine ctx={ctx.subCtx(w => w.automaticallyAssignTo)} />
          <CheckboxLine ctx={ctx.subCtx(w => w.assignedToMandatory)} inlineCheckbox />
        </div>
      </div>

    </div>
  );
}
