import * as React from 'react'
import { TypeContext, ValueLine } from '@framework/Lines'
import { SkillGroupEntity } from '../Agile360.ProMT';

export default function SkillGroup(p: { ctx: TypeContext<SkillGroupEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <ValueLine ctx={ctx.subCtx(s => s.name)} />
    </div>
  );
}

