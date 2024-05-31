import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';

export default function Practice(p: { ctx: TypeContext<PracticeEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
          <AutoLine ctx={ctx.subCtx(s => s.practiceLead)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.organizationalUnit)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.principal)} />
        </div>
      </div>

      <EntityStrip ctx={ctx.subCtx(s => s.importantSkills)} labelColumns={2} />


      {ctx.value.isNew || <SearchValueLine ctx={ctx} findOptions={{
        queryName: UserEntity,
        filterOptions: [{
          token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.practice),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

