import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip, EntityTable, EntityLine } from '@framework/Lines'
import { ProjectRoleEntity } from '../Meros.Planning';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { ExternalProjectMemberEntity } from '../../Meros.Project/Meros.Project';

export default function ProjectRole(p: { ctx: TypeContext<ProjectRoleEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      {ctx.value.project && <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly/>}
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      {ctx.value.project && <EntityStrip ctx={ctx.subCtx(s => s.assignedTo)}         
        findOptionsDictionary={{
          [ExternalProjectMemberEntity.typeName]:
            { queryName: ExternalProjectMemberEntity, filterOptions: [{ token: ExternalProjectMemberEntity.token(a => a.project), value: ctx.value.project }] }
        }}
      />}      
    </div>
  );
}

