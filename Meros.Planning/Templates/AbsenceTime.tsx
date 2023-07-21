import * as React from 'react'
import { EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { AbsenceTimeEntity } from '../Meros.Planning';

export default function AbsenceTime(p: { ctx: TypeContext<AbsenceTimeEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(s => s.startDate)} />
          <ValueLine ctx={ctx.subCtx(s => s.endDate)} />
        </div>
      </div>
      <ValueLine ctx={ctx.subCtx(s => s.illness)} inlineCheckbox />
    </div>
  );
}

