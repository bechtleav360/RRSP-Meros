import * as React from 'react'
import { EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { getToString } from '@framework/Signum.Entities';
import { StatusReportEntity, StatusReportTemplateEntity } from '../Meros.StatusReport';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { getTypeInfos } from '@framework/Reflection';

export default function StatusReportTemplate(p: { ctx: TypeContext<StatusReportTemplateEntity> }): React.JSX.Element {
  const ctx = p.ctx;

  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.domain)} readOnly />
      {StatusReportTemplateEntity.tryPropertyRoute(a => a.customer) && getTypeInfos(StatusReportTemplateEntity.propertyRouteAssert(a => a.customer).typeReference()!).length > 0 &&
        <EntityCombo ctx={ctx.subCtx(w => w.customer)} findOptions={{
        queryName: CustomerEntity,
        filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<IDomainEntity>("Domains").any(), value: ctx.value.domain }]
        }} />}
      <EntityLine ctx={ctx.subCtx(w => w.template)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query).getToString(), value: StatusReportEntity.typeName, frozen: true }]
        }}
      />
    </div>
  );
}

