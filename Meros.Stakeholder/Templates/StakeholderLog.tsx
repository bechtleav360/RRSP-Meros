import * as React from 'react'
import { ValueLine, EntityLine, TypeContext } from '@framework/Lines'
import { StakeholderLogEntity } from '../Meros.Stakeholder';

export default function StakeholderLog(p: { ctx: TypeContext<StakeholderLogEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 2 });
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(s => s.stakeholder)} readOnly />
      <ValueLine ctx={ctx.subCtx(s => s.date)} valueColumns={4} />
      <ValueLine ctx={ctx.subCtx(s => s.comment)} />
    </div>
  );
}

