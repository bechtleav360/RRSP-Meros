import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';

export default function Skill(p: { ctx: TypeContext<SkillEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <EntityCombo ctx={ctx.subCtx(s => s.group)} create />
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />

      {ctx.value.isNew || <SearchControl showTitle="display-4" findOptions={{
        queryName: UserSkillEntity,
        filterOptions: [{
          token: UserSkillEntity.token(a => a.skill),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

