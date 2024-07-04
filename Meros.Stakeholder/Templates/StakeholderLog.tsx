import * as React from 'react'
import { AutoLine, EntityLine, TypeContext } from '@framework/Lines'
import { StakeholderLogEntity } from '../Meros.Stakeholder';

export default function StakeholderLog(p: { ctx: TypeContext<StakeholderLogEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 2 });
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(s => s.stakeholder)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.date)} valueColumns={4} />
      <AutoLine ctx={ctx.subCtx(s => s.comment)} />
    </div>
  );
}

