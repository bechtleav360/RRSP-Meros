import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip, EntityTable, EntityLine } from '@framework/Lines'
import { RASCIRoleEntity } from '../Meros.Planning';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { ExternalMemberEntity } from '../../Meros.Project/Meros.Project';

export default function RASCIRole(p: { ctx: TypeContext<RASCIRoleEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      {ctx.value.owner && <AutoLine ctx={ctx.subCtx(s => s.owner)} readOnly />}
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      {ctx.value.owner && <EntityStrip ctx={ctx.subCtx(s => s.assignedTo)}         
        findOptionsDictionary={{
          [ExternalMemberEntity.typeName]:
            { queryName: ExternalMemberEntity, filterOptions: [{ token: ExternalMemberEntity.token(a => a.domain), value: ctx.value.owner }] }
        }}
      />}      
    </div>
  );
}

