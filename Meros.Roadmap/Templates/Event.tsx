import * as React from 'react'
import { EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { EventEntity } from '../Agile360.ProMT'



export default function Event(p: { ctx: TypeContext<EventEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.project)} readOnly />
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.date)} />
          <ValueLine ctx={ctx.subCtx(r => r.color)} />
        </div>
      </div>
      <ValueLine ctx={ctx.subCtx(r => r.description)} labelColumns={2}  />
    </div>
  );
}

