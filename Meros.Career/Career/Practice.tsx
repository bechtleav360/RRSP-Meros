import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { CarrerPathEntity, OrganizationalUnitEntity, PositionEntity, PracticeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl, SearchValue, SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { SimpleHtmlEditor } from './SalaryRange';

export default function Practice(p: { ctx: TypeContext<PracticeEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctxB = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.shortName)} />
          <AutoLine ctx={ctx.subCtx(s => s.practiceLead)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.organizationalUnit)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.principal)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.fullName)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.principal)} />
        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(s => s.fullName)} labelColumns={2} />

      <div className="row">
        <div className="col-sm-6">
          {ctx.value.isNew || <SearchValueLine ctx={ctx} findOptions={{
            queryName: UserEntity,
            filterOptions: [{
              token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.practice),
              value: ctx.value,
            }]
          }} />}
        </div>
      </div>

      {ctx.value.isNew || <div className="mb-4">
        <SearchControl showTitle="display-7" ctx={ctx} findOptions={{
        queryName: CarrerPathEntity,
        filterOptions: [{
          token: CarrerPathEntity.token(a => a.relatedToPractice),
          value: ctx.value,
        },
        {
          token: CarrerPathEntity.token(a => a.organizationalUnit),
          value: ctx.value.organizationalUnit,
        }
        ],
        columnOptionsMode: "ReplaceAll",
        columnOptions: [
          { token: CarrerPathEntity.token(a => a.id), },
          { token: CarrerPathEntity.token(a => a.name), },
          { token: CarrerPathEntity.token(a => a.entity.specificSkills).separatedByComma(), },
        ]
      }} />
      </div>}

      <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.description)} />
      <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.goals)} />
      <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.tasks)} />
      <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.technologies)} />
    </div>
  );
}

