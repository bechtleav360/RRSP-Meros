import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip, EntityTable, EntityLine } from '@framework/Lines'
import { ProjectRoleAssignedToEmbedded, ProjectRoleEntity } from '../Meros.Planning';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { ExternalProjectMemberEntity } from '../../Meros.Project/Meros.Project';

export default function ProjectRole(p: { ctx: TypeContext<ProjectRoleEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      {ctx.value.project && <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly/>}
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      {ctx.value.project && <EntityTable ctx={ctx.subCtx(s => s.assignedTo)}         
        createOnBlurLastRow
        columns={EntityTable.typedColumns<ProjectRoleAssignedToEmbedded>([
        {
          property: p => p.user,
          template: (ectx) => <AutoFocus delay={100}>
            <EntityLine ctx={ectx.subCtx(r => r.user)}
              findOptionsDictionary={{
                [ExternalProjectMemberEntity.typeName]: 
                  {queryName: ExternalProjectMemberEntity,filterOptions: [{ token: ExternalProjectMemberEntity.token(a => a.project), value: ctx.value.project }]}}}
            />
          </AutoFocus>,
        }])}      
      />}      
    </div>
  );
}

