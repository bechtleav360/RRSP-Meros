import * as React from 'react'
import { ValueLine, TypeContext } from '@framework/Lines'
import { TypicalDayEmbedded } from './Meros.WorkLogs';

export default function TypicalDay(p: { ctx: TypeContext<TypicalDayEmbedded> }) {
  const ctx = p.ctx.subCtx({ formGroupStyle: "BasicDown" });
  return (
    <div className="row">
      <div className="col-sm-3">
        <ValueLine ctx={ctx.subCtx(a => a.startWorkTime)} />
      </div>                 
      <div className="col-sm-3">
        <ValueLine ctx={ctx.subCtx(a => a.startLunchTime)} />
      </div>                 
      <div className="col-sm-3">
        <ValueLine ctx={ctx.subCtx(a => a.endLunchTime)} />
      </div>                 
      <div className="col-sm-3">
        <ValueLine ctx={ctx.subCtx(a => a.endWorkTime)} />
      </div>
    </div>
  );
}
