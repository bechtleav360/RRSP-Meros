import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, FormGroup } from '@framework/Lines'
import { RoleAssignmentEntity } from '../Meros.Career';
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient';


export default function RoleAssignment(p: { ctx: TypeContext<RoleAssignmentEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  var readOnly = RoleAssignmentEntity.typeInfo().minTypeAllowed == "Read";

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.role)} readOnly />
          <AutoLine ctx={ctx.subCtx(a => a.user)} readOnly />
          <AutoLine ctx={ctx.subCtx(a => a.creationDate)} readOnly />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.status)} readOnly={readOnly} />
          <AutoLine ctx={ctx.subCtx(a => a.fromDate)} readOnly={readOnly} />
          <AutoLine ctx={ctx.subCtx(a => a.toDate)} readOnly={readOnly} />
        </div>
      </div>

    </div>
  );
}
