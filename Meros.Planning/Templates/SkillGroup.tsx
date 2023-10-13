import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { SkillGroupEntity } from '../Meros.Planning';

export default function SkillGroup(p: { ctx: TypeContext<SkillGroupEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
    </div>
  );
}

