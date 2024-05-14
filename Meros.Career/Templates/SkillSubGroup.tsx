import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { SkillEntity } from '../Meros.Career';

export default function Skill(p: { ctx: TypeContext<SkillEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <EntityCombo ctx={ctx.subCtx(s => s.group)} create />
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />
    </div>
  );
}

