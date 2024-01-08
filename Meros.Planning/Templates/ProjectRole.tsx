import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { ProjectRoleEntity } from '../Meros.Planning';

export default function ProjectRole(p: { ctx: TypeContext<ProjectRoleEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      {ctx.value.project && <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly/>}
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      {ctx.value.project && <AutoLine ctx={ctx.subCtx(s => s.assignedTo)} />}
    </div>
  );
}

