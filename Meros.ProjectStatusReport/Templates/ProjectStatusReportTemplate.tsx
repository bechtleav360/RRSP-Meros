import * as React from 'react'
import { EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { ProjectStatusReportEntity, ProjectStatusReportTemplateEntity } from '../Agile360.ProMT';
import { ProjectEntity } from '../../Working/Agile360.Working';
import { CustomerEntity } from '../../Billing/Agile360.Billing';
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { getToString } from '@framework/Signum.Entities';

export default function ProjectStatusReportTemplate(p: { ctx: TypeContext<ProjectStatusReportTemplateEntity> }) {
  const ctx = p.ctx;

  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.project)} readOnly />
      <EntityCombo ctx={ctx.subCtx(w => w.customer)} findOptions={{
        queryName: CustomerEntity,
        filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value.project }]
      }}/>
      <EntityLine ctx={ctx.subCtx(w => w.template)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query).getToString(), value: ProjectStatusReportEntity.typeName, frozen: true }]
        }}
      />
    </div>
  );
}

