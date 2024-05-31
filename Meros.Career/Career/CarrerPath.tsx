import * as React from 'react'
import { AutoLine, EntityCombo, EntityLine, EntityStrip, TypeContext } from '@framework/Lines'
import { CarrerPathEntity, OrganizationalUnitEntity, PositionEntity, PracticeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';


export default function CarrerPath(p: { ctx: TypeContext<CarrerPathEntity>; }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(s => s.organizationalUnit)} />
          <EntityLine ctx={ctx.subCtx(s => s)} />
        </div>
      </div>

      {ctx.value.isNew || <SearchValueLine ctx={ctx} findOptions={{
        queryName: UserEntity,
        filterOptions: [{
          token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.practice),
          value: ctx.value,
        }]
      }} />}

      {ctx.value.isNew || <SearchControl showTitle="display-6" findOptions={{
        queryName: PositionEntity,
        filterOptions: [{
          token: PositionEntity.token(a => a.carrerPath),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}
