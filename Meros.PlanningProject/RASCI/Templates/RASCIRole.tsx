import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip, EntityTable, EntityLine } from '@framework/Lines'
import { AutoFocus } from '@framework/Components/AutoFocus';
import { RASCIRoleEntity } from '../Meros.PlanningProject.RASCI';
import { ExternalMemberEntity } from '../../../Meros.Project/Meros.Project';

export default function RASCIRole(p: { ctx: TypeContext<RASCIRoleEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      {ctx.value.domain && <AutoLine ctx={ctx.subCtx(s => s.domain)} readOnly />}
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      {ctx.value.domain && <EntityStrip ctx={ctx.subCtx(s => s.assignedTo)}         
        findOptionsDictionary={{
          [ExternalMemberEntity.typeName]:
            { queryName: ExternalMemberEntity, filterOptions: [{ token: ExternalMemberEntity.token(a => a.domain), value: ctx.value.domain }] }
        }}
      />}      
    </div>
  );
}

