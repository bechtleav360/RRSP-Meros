import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityTable } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, RoleDefinitionEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';

export default function RoleDefinition(p: { ctx: TypeContext<RoleDefinitionEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>

      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <div className="row">
        <div className="col-sm-6">
      <AutoLine ctx={ctx.subCtx(s => s.type)} />
      <AutoLine ctx={ctx.subCtx(s => s.scope)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.maxHours)} />
          <AutoLine ctx={ctx.subCtx(s => s.assignmentDuration)} />

        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(s => s.description)} />
      <EntityTable ctx={ctx.subCtx(s => s.requirements)} />
      <EntityTable ctx={ctx.subCtx(s => s.tasks)} />

      {ctx.value.isNew || <SearchControl showTitle="display-4" findOptions={{
        queryName: UserEntity,
        filterOptions: [{
          token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.position),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

