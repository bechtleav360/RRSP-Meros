import * as React from 'react'
import { EntityLine, TypeContext, AutoLine } from '@framework/Lines'
import { AbsenceTimeEntity, AbsenceTimeMessage, TaskAbsenceMixin } from '../Meros.Planning';
import { useForceUpdate } from '@framework/Hooks';
import { TaskEntity } from '../../Meros.Tasks/Meros.Tasks';

export default function AbsenceTime(p: { ctx: TypeContext<AbsenceTimeEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate()
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  function handleDateChange() {
    if (ctx.value.startDate != ctx.value.endDate) {
      ctx.value.isHalfDay = false;
      ctx.value.halfDay = null;
      ctx.value.modified = true;
    }
    forceUpdate();
  }

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.type)} onChange={forceUpdate} helpText={ctx.value.type == 'Other' && <>
            <EntityLine ctx={ctx.subCtx(s => s.task)} mandatory={ctx.value.type == 'Other'} findOptions={{
              queryName: TaskEntity,
              filterOptions: [{token: TaskEntity.token(t => t.entity).mixin(TaskAbsenceMixin).append(t => t.isBookableAsAbsenceTime), value: true, frozen: true}]
            }} />
            <AutoLine ctx={ctx.subCtx(s => s.comment)} mandatory={ctx.value.type == 'Other'} />
            </>}/>
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.startDate)} onChange={handleDateChange} />
          <AutoLine ctx={ctx.subCtx(s => s.endDate)} onChange={handleDateChange} />
          <AutoLine ctx={ctx.subCtx(s => s.isHalfDay)} readOnly={ctx.value.startDate != ctx.value.endDate || undefined} onChange={forceUpdate}
            helpText={ctx.value.startDate != ctx.value.endDate && <span>{AbsenceTimeMessage.HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual.niceToString()}</span>}
          />

          <AutoLine ctx={ctx.subCtx(s => s.halfDay)} readOnly={!ctx.value.isHalfDay || undefined} mandatory={ctx.value.isHalfDay} />
        </div>
      </div>
    </div>
  );
}

