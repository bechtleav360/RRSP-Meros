import * as React from 'react'
import { AutoLine, EntityLine, TypeContext } from '@framework/Lines'
import { ResourceLedgerMoveHourModel } from '../Meros.WorkLogs.Documents';

export default function ResourceLedgerMoveHour(p: { ctx: TypeContext<ResourceLedgerMoveHourModel> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 3 });
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.targetResource)} />
      <AutoLine ctx={ctx.subCtx(w => w.hour)} />
    </div>
  );
}

