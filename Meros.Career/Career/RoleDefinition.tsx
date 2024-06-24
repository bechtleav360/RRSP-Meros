import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityTable, EntityRepeater } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, RoleDefinitionEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { SimpleHtmlEditor } from './SalaryRange';

export default function RoleDefinition(p: { ctx: TypeContext<RoleDefinitionEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctxB = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>

      <AutoLine ctx={ctxB.subCtx(s => s.name)} />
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

      <SimpleHtmlEditor ctx={ctxB.subCtx(s => s.description)} />
      <SimpleHtmlEditor ctx={ctxB.subCtx(s => s.tasks)} />
      <SimpleHtmlEditor ctx={ctxB.subCtx(s => s.requirements)} />

      {ctx.value.isNew || <SearchControl showTitle="display-6" findOptions={{
        queryName: UserEntity,
        filterOptions: [{
          token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.roleAssigmnents).element().append(a => a.role),
          value: ctx.value,
          removeElementWarning: true,
        }],
        columnOptionsMode: "InsertStart",
        columnOptions: [{
          token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.roleAssigmnents).element().append(a => a.status),
        }]
      }} />}
    </div>
  );
}

