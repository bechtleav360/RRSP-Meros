import * as React from 'react'
import { EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { ProjectWorkPackageEntity, ProjectWorkPackageTemplateEntity } from '../Meros.Planning.WorkPackage';

export default function ProjectWorkPackageTemplate(p: { ctx: TypeContext<ProjectWorkPackageTemplateEntity> }): React.JSX.Element {
  const ctx = p.ctx;

  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.project)} readOnly />
      <EntityLine ctx={ctx.subCtx(w => w.template)}
        findOptions={{
          queryName: WordTemplateEntity,
          filterOptions: [{ token: WordTemplateEntity.token(a => a.query).getToString(), value: ProjectWorkPackageEntity.typeName, frozen: true }]
        }}
      />
    </div>
  );
}

