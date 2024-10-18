import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { CareerPathEntity, OrganizationalUnitEntity, PracticeEntity, SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';

export default function OrganizationalUnit(p: { ctx: TypeContext<OrganizationalUnitEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.principals)} />
      <AutoLine ctx={ctx.subCtx(s => s.order)} />

      {ctx.value.isNew || <SearchControl showTitle="display-6" findOptions={{
        queryName: PracticeEntity,
        filterOptions: [{
          token: PracticeEntity.token(a => a.organizationalUnit),
          value: ctx.value,
        }]
      }} />}

      {ctx.value.isNew || <SearchControl showTitle="display-6" findOptions={{
        queryName: CareerPathEntity,
        filterOptions: [{
          token: CareerPathEntity.token(a => a.organizationalUnit),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

