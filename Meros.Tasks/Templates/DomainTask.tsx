import * as React from 'react'
import { BoardEntity, ColumnEntity, DynamicTaskScriptEntity, TaskLabelEntity, TaskLabelMessage, TaskEntity, DomainTaskMixin } from '../Meros.Tasks'
import { TypeContext, EntityStrip, AutoLine, CheckboxLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { IDomainEntity,
ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { getMixin, tryGetMixin } from '@framework/Signum.Entities';
import { toNumberFormat } from '@framework/Reflection';

export function DomainTask(p: { ctx: TypeContext<IDomainEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  return (
  <fieldset>
    <legend>{ProjectMessage.Working.niceToString()}</legend>
      <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
        findOptions={{ queryName: BoardEntity, filterOptions: [{ token: BoardEntity.token(a => a.domain), value: ctx.value }]}}
        create
    />
      <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
        findOptions={{ queryName: TaskEntity, filterOptions: [{ token: TaskEntity.token(a => a.domain), value: ctx.value }], includeDefaultFilters: true }}
        create
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: TaskLabelEntity, filterOptions: [{ token: TaskLabelEntity.token(a => a.domain), value: ctx.value }] }}
        create
    />
    <EntityStrip ctx={ctx.subCtx(DomainTaskMixin).subCtx(p => p.labelTypes)} vertical helpText={<span>{TaskLabelMessage.ControlsTheDropDownListsThatWillBeShownInATaskBoard.niceToString()} </span>} />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: DynamicTaskScriptEntity, filterOptions: [{ token: DynamicTaskScriptEntity.token(a => a.domain), value: ctx.value }] }}
        create
    />
  </fieldset>);
}


export function DomainTaskOption(p: { ctx: TypeContext<IDomainEntity>, extraCheckboxes?: React.ReactElement }): React.JSX.Element {
  var ctx = p.ctx;
  var taskMixin = getMixin(ctx.value, DomainTaskMixin);

  return (
    <div className="row">
      <div className="col-sm-3">
        <AutoLine ctx={ctx.subCtx(DomainTaskMixin).subCtx(p => p.dueDateDanger)} formGroupStyle="Basic" formSize="xs" helpText={toNumberFormat("0.00").format(taskMixin.dueDateDanger / 24) + " days"} onChange={() => ctx.frame?.frameComponent.forceUpdate()} />
        <AutoLine ctx={ctx.subCtx(DomainTaskMixin).subCtx(p => p.dueDateWarning)} formGroupStyle="Basic" formSize="xs" helpText={toNumberFormat("0.00").format(taskMixin.dueDateWarning / 24) + " days"} onChange={() => ctx.frame?.frameComponent.forceUpdate()} />
        <CheckboxLine ctx={ctx.subCtx(DomainTaskMixin).subCtx(p => p.hidePriority)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(DomainTaskMixin).subCtx(p => p.complexTaskCreate)} inlineCheckbox="block" />
      </div>
      <div className="col-sm-6 offset-sm-2">
        <CheckboxLine ctx={ctx.subCtx(DomainTaskMixin).subCtx(p => p.trackTaskAssignedLogs)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(DomainTaskMixin).subCtx(p => p.dontShowInMyWorkDropDownMenu)} inlineCheckbox="block" />
        {p.extraCheckboxes}
      </div>
    </div>
  );
}
