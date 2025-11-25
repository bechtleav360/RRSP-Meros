import * as React from 'react'
import { EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { getToString } from '@framework/Signum.Entities';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { PortfolioQuery, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { RiskTemplateEntity } from '../Meros.Risk';
import { getQueryKey } from '@framework/Reflection';

export default function ProjectRiskTemplate(p: { ctx: TypeContext<RiskTemplateEntity> }): React.JSX.Element {
  const ctx = p.ctx;

  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.domain)} readOnly />
      {ProjectEntity.isLite(ctx.value.domain) && <EntityCombo ctx={ctx.subCtx(w => w.customer)} findOptions={{
        queryName: CustomerEntity,
        filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value.domain }]
      }} />}
      <EntityLine ctx={ctx.subCtx(w => w.template)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query?.key), value: getQueryKey(PortfolioQuery.Domains), frozen: true }]
        }}
      />
      <EntityLine ctx={ctx.subCtx(w => w.onlyPercentTemplate)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query?.key), value: getQueryKey(PortfolioQuery.Domains), frozen: true }]
        }}
      />
    </div>
  );
}

