import * as React from 'react'
import { EntityLine, TypeContext } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ProjectStakeholderTemplateEntity } from '../Meros.Stakeholder';

export default function ProjectStakeholderTemplate(p: { ctx: TypeContext<ProjectStakeholderTemplateEntity> }): React.JSX.Element {
  const ctx = p.ctx;

  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.project)} readOnly />
      <EntityLine ctx={ctx.subCtx(w => w.template)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query).getToString(), value: ProjectEntity.typeName, frozen: true }]
        }}
      />
    </div>
  );
}

