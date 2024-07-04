import * as React from 'react'
import { EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { getToString } from '@framework/Signum.Entities';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { MeetingProtocolEntity, ProjectProtocolTemplateEntity } from '../Meros.Protocol';

export default function ProjectProtocolTemplate(p: { ctx: TypeContext<ProjectProtocolTemplateEntity> }): React.JSX.Element {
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
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query).getToString(), value: MeetingProtocolEntity.typeName, frozen: true }]
        }}
      />
    </div>
  );
}

