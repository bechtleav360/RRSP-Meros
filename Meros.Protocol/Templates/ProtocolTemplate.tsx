import * as React from 'react'
import { EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { getToString } from '@framework/Signum.Entities';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { MeetingProtocolEntity, ProtocolTemplateEntity } from '../Meros.Protocol';
import { getTypeInfos } from '@framework/Reflection';

export default function ProtocolTemplate(p: { ctx: TypeContext<ProtocolTemplateEntity> }): React.JSX.Element {
  const ctx = p.ctx;

  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.domain)} readOnly />
      {ProtocolTemplateEntity.tryPropertyRoute(a => a.customer) && getTypeInfos(ProtocolTemplateEntity.propertyRouteAssert(a => a.customer).typeReference()!).length > 0 && <EntityCombo ctx={ctx.subCtx(w => w.customer)} findOptions={{
        queryName: CustomerEntity,
        filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Domains").any(), value: ctx.value.domain }]
      }} />}
      <EntityLine ctx={ctx.subCtx(w => w.template)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query).getToString(), value: MeetingProtocolEntity.typeName, frozen: true }]
        }}
      />
    </div>
  );
}

