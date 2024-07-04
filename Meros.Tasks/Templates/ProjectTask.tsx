import * as React from 'react'
import { BoardEntity, ColumnEntity, DynamicTaskScriptEntity, LabelEntity, LabelMessage, ProjectTaskMixin, TaskEntity } from '../Meros.Tasks'
import { TypeContext, EntityStrip, AutoLine, CheckboxLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { getMixin } from '@framework/Signum.Entities';
import { toNumberFormat } from '@framework/Reflection';

export default function ProjectTask(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  var taskMixin = getMixin(ctx.value, ProjectTaskMixin);

  return (
  <fieldset>
    <legend>{ProjectMessage.Working.niceToString()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: BoardEntity, filterOptions: [{ token: BoardEntity.token(a => a.project), value: ctx.value }] }}
      create={taskMixin.syncIntegration == null}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(a => a.project), value: ctx.value }] }}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: TaskEntity, filterOptions: [{ token: TaskEntity.token(a => a.project), value: ctx.value }] }}
      create={taskMixin.syncIntegration == null}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: LabelEntity, filterOptions: [{ token: LabelEntity.token(a => a.project), value: ctx.value }] }}
      create={taskMixin.syncIntegration == null}
    />
    <EntityStrip ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.labelTypes)} vertical helpText={<span>{LabelMessage.ControlsTheDropDownListsThatWillBeShownInATaskBoard.niceToString()} </span>} />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: DynamicTaskScriptEntity, filterOptions: [{ token: DynamicTaskScriptEntity.token(a => a.project), value: ctx.value }] }}
      create={taskMixin.syncIntegration == null}
    />
  </fieldset>);
}


export function ProjectTaskOption(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  var taskMixin = getMixin(ctx.value, ProjectTaskMixin);

  return (
    <div className="row">
      <div className="col-sm-3">
        <AutoLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.dueDateDanger)} formGroupStyle="Basic" formSize="xs" helpText={toNumberFormat("0.00").format(taskMixin.dueDateDanger / 24) + " days"} onChange={() => ctx.frame?.frameComponent.forceUpdate()} />
        <AutoLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.dueDateWarning)} formGroupStyle="Basic" formSize="xs" helpText={toNumberFormat("0.00").format(taskMixin.dueDateWarning / 24) + " days"} onChange={() => ctx.frame?.frameComponent.forceUpdate()} />
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.hidePriority)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.complexTaskCreate)} inlineCheckbox="block" />
      </div>
      <div className="col-sm-6 offset-sm-2">
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.trackTaskAssignedLogs)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.shareWorkLogsBetweenMembers)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.workLogCommentMandatory)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.alignNewWorklogsToSlotsOf15Mins)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.dontShowInMyProjectsDropDownMenu)} inlineCheckbox="block" />
        <CheckboxLine ctx={ctx.subCtx(ProjectTaskMixin).subCtx(p => p.allowCreateWorkLogOnClosedTask)} inlineCheckbox="block" />
      </div>
    </div>
  );
}
