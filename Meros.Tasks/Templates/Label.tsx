import * as React from 'react'
import { LabelEntity, LabelMessage, ProjectTaskMixin, TaskEntity } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine, EntityCombo, CheckboxLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { useForceUpdate } from '@framework/Hooks';
import '../Board/board.css'
import { Color } from '@framework/Basics/Color';
import { TasksClient } from '../TasksClient';
import { is, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';

export default function Label(p: { ctx: TypeContext<LabelEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  var isIteration = ctx.value.type?.kind == "Iteration";
  var projectLabelTypes = Finder.useInDBList(ctx.value.project, ProjectEntity.token(p => p.entity).mixin(ProjectTaskMixin).append(p => p.labelTypes).element(), [ctx.value.project]);
  
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly={!ctx.value.isNew} />
        </div>
        <div className="col-sm-6">
          <EntityCombo ctx={ctx.subCtx(b => b.type)} onChange={forceUpdate}
            helpText={
             ctx.value.type && projectLabelTypes &&
                  !projectLabelTypes.some(l => is(l, toLite(ctx.value.type))) ? <span className="text-warning">{LabelMessage.WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration.niceToString(ctx.value.type.toStr)}</span> : 
              <span>{LabelMessage.SettingTheTypeGroupsLabelsTogetherInADropDownList.niceToString()}</span>}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.name)} onChange={() => forceUpdate()} />
        </div>
        <div className="col-sm-6 pt-4">
          <CheckboxLine ctx={ctx.subCtx(b => b.forPlanning)} inlineCheckbox />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(t => t.color, { labelColumns: 4 })} onChange={() => forceUpdate()} />
        </div>
        <div className="col-sm-2">
          <ul className="task-tags mt-4">
            <li className="task-tag" style={{ backgroundColor: ctx.value.color || TasksClient.defaultGray, color: Color.tryParse(ctx.value.color || TasksClient.defaultGray)?.opositePole().toString() || "black" }} title={ctx.value.name}>{(ctx.value.name || "").etc(20)}</li>
          </ul>
        </div>
        <div className="col-sm-3">
          {isIteration && <AutoLine ctx={ctx.subCtx(b => b.sprintStart)} />}
        </div>
        <div className="col-sm-3">
          {isIteration && <AutoLine ctx={ctx.subCtx(b => b.sprintEnd)} />}
        </div>
      </div>

      {!ctx.value.isNew &&
        <div className="row">
        <div className="col-sm-6">
          <SearchValueLine ctx={ctx} findOptions={{
              queryName: TaskEntity,
              filterOptions: [{ token: TaskEntity.token(a => a.entity.labels).any(), value: ctx.value }]
            }} />
          </div>
        </div>
      }
    </div>
  );
}
