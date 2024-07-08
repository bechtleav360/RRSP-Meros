import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { SkillEntity, SkillGroupEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';

export default function SkillGroup(p: { ctx: TypeContext<SkillGroupEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.isGeneral)} />

      {ctx.value.isNew || <SearchControl showTitle="display-4" findOptions={{
        queryName: SkillEntity,
        filterOptions: [{
          token: SkillEntity.token(a => a.group),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

