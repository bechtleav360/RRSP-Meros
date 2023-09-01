import * as React from 'react'
import { EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { AbsenceTimeEntity, AbsenceTimeMessage } from '../Meros.Planning';
import { useForceUpdate } from '@framework/Hooks';

export default function AbsenceTime(p: { ctx: TypeContext<AbsenceTimeEntity> }) {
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
          <ValueLine ctx={ctx.subCtx(s => s.type)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(s => s.startDate)} onChange={handleDateChange} />
          <ValueLine ctx={ctx.subCtx(s => s.endDate)} onChange={handleDateChange} />
          <ValueLine ctx={ctx.subCtx(s => s.isHalfDay)} readOnly={ctx.value.startDate != ctx.value.endDate || undefined} onChange={forceUpdate}
            helpText={ctx.value.startDate != ctx.value.endDate && <span>{AbsenceTimeMessage.HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual.niceToString()}</span>}
          />

          <ValueLine ctx={ctx.subCtx(s => s.halfDay)} readOnly={!ctx.value.isHalfDay || undefined} mandatory={ctx.value.isHalfDay} />
        </div>
      </div>
    </div>
  );
}

