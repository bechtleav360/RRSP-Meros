import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, FormGroup } from '@framework/Lines'
import { Finder } from '@framework/Finder'
import { RoleAssignmentEntity, RoleDefinitionEntity, UserCareerMixin } from '../Meros.Career';
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient';
import { SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { useForceUpdate } from '@framework/Hooks';


export default function RoleAssignment(p: { ctx: TypeContext<RoleAssignmentEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  var isOld = !ctx.value.isNew;
  var readOnly = RoleAssignmentEntity.typeInfo().minTypeAllowed == "Read";
  const forceUpdate = useForceUpdate();


  async function recalculateScope() {

    if (ctx.value.role == null || ctx.value.user == null)
      ctx.value.scope = null;
    else {

      const scope = await Finder.inDB(ctx.value.role, RoleDefinitionEntity.token(a => a.scope));

      ctx.value.scope =
        scope == "Practice" ? await Finder.inDB(ctx.value.user, UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.practice)) :
          scope == "OrganizationalUnit" ? await Finder.inDB(ctx.value.user, UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.organizationalUnit)) :
            null;
    }

    forceUpdate();
  }

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.role)} readOnly={isOld} onChange={recalculateScope} />
          <AutoLine ctx={ctx.subCtx(a => a.user)} readOnly={isOld} onChange={recalculateScope} />
          <AutoLine ctx={ctx.subCtx(a => a.creationDate)} readOnly={isOld} />
          <AutoLine ctx={ctx.subCtx(a => a.scope)} readOnly={isOld} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.status)} readOnly={readOnly} onChange={forceUpdate} />
          <AutoLine ctx={ctx.subCtx(a => a.fromDate)} readOnly={readOnly} mandatory={ctx.value.status == "Assigned" || ctx.value.status == "Finished"} />
          <AutoLine ctx={ctx.subCtx(a => a.toDate)} readOnly={readOnly} mandatory={ctx.value.status == "Finished"} />
        </div>
      </div>

    </div>
  );
}
