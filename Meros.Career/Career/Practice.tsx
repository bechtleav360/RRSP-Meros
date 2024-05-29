import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';

export default function Practice(p: { ctx: TypeContext<PracticeEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.organizationalUnit)} />

      {ctx.value.isNew || <SearchControl showTitle="display-4" findOptions={{
        queryName: PositionEntity,
        filterOptions: [{
          token: PositionEntity.token(a => a.practice),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

