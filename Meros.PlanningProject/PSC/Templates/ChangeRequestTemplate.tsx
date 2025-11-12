import * as React from 'react'
import { EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { ChangeRequestEntity, ChangeRequestTemplateEntity } from '../Meros.PlanningProject.PSC';

export default function ChangeRequestTemplate(p: { ctx: TypeContext<ChangeRequestTemplateEntity> }): React.JSX.Element {
  const ctx = p.ctx;

  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.project)} readOnly />
      <EntityLine ctx={ctx.subCtx(w => w.template)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query).getToString(), value: ChangeRequestEntity.typeName, frozen: true }]
        }}
      />
    </div>
  );
}

