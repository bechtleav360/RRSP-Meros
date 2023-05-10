import * as React from 'react'
import { EntityLine, TypeContext, ValueLine } from '@framework/Lines';
import { WorkLocationLogEntity } from '../Agile360.Working';

export default function WorkLocationLog(p: { ctx: TypeContext<WorkLocationLogEntity> }) {
  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(b => b.user)} readOnly />
      <ValueLine ctx={ctx.subCtx(b => b.date)} readOnly />
      <ValueLine ctx={ctx.subCtx(b => b.lastChange)} readOnly />
      <ValueLine ctx={ctx.subCtx(b => b.inOffice)} />
    </div>
  );
}
