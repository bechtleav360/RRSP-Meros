import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';

export default function Position(p: { ctx: TypeContext<PositionEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
          <AutoLine ctx={ctx.subCtx(s => s.salaryRange)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.practice)} />
          {ctx.value.isNew || <SearchValueLine ctx={ctx} findOptions={{
            queryName: UserEntity,
            filterOptions: [{
              token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.position),
              value: ctx.value,
            }]
          }} />}
        </div>
      </div>
    </div>
  );
}

