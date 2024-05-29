import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { OrganizationalUnitEntity, PracticeEntity, SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';

export default function OrganizationalUnit(p: { ctx: TypeContext<OrganizationalUnitEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.principal)} />

      {ctx.value.isNew || <SearchControl showTitle="display-4" findOptions={{
        queryName: PracticeEntity,
        filterOptions: [{
          token: PracticeEntity.token(a => a.organizationalUnit),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

