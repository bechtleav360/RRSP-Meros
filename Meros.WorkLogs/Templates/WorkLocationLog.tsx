import * as React from 'react'
import { EntityLine, TypeContext, AutoLine } from '@framework/Lines';
import { WorkLocationLogEntity } from '../Meros.WorkLogs';

export default function WorkLocationLog(p: { ctx: TypeContext<WorkLocationLogEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(b => b.user)} readOnly />
      <AutoLine ctx={ctx.subCtx(b => b.date)} readOnly />
      <AutoLine ctx={ctx.subCtx(b => b.lastChange)} readOnly />
      <AutoLine ctx={ctx.subCtx(b => b.workLocation)} />
    </div>
  );
}
