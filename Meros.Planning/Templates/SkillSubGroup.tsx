import * as React from 'react'
import { EntityCombo, TypeContext, ValueLine } from '@framework/Lines'
import { SkillSubGroupEntity } from '../Agile360.ProMT';

export default function SkillSubGroup(p: { ctx: TypeContext<SkillSubGroupEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <EntityCombo ctx={ctx.subCtx(s => s.group)} create />
      <ValueLine ctx={ctx.subCtx(s => s.name)} />
      <ValueLine ctx={ctx.subCtx(s => s.description)} />
    </div>
  );
}

