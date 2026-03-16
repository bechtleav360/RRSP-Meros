import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, FormGroup } from '@framework/Lines'
import { Finder } from '@framework/Finder'
import { RoleAssignmentEntity, RoleDefinitionEntity, UserCareerMixin } from '../Meros.Career';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient';
import { SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { useForceUpdate } from '@framework/Hooks';
import { SimpleHtmlEditor } from './SalaryRange';
import { is } from '@framework/Signum.Entities';


export default function RoleAssignment(p: { ctx: TypeContext<RoleAssignmentEntity>, readonlyFields : boolean }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const isOld = !ctx.value.isNew;
  const isTalent = RoleAssignmentEntity.typeInfo().minTypeAllowed != "Write";
  const forceUpdate = useForceUpdate();
  const type = Finder.useInDB(p.ctx.value.role, RoleDefinitionEntity.token(a => a.type)); 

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
          <AutoLine ctx={ctx.subCtx(a => a.role)} readOnly={isOld || p.readonlyFields} onChange={recalculateScope} />
          <AutoLine ctx={ctx.subCtx(a => a.user)} readOnly={isOld || p.readonlyFields} onChange={recalculateScope} />
          <AutoLine ctx={ctx.subCtx(a => a.creationDate)} readOnly={isOld || p.readonlyFields} />
          <AutoLine ctx={ctx.subCtx(a => a.scope)} readOnly={isOld || p.readonlyFields} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.status)} readOnly={isTalent} onChange={forceUpdate} />
          <AutoLine ctx={ctx.subCtx(a => a.fromDate)} readOnly={isTalent} mandatory={ctx.value.status == "Assigned" || ctx.value.status == "Finished"} />
          <AutoLine ctx={ctx.subCtx(a => a.toDate)} readOnly={isTalent} mandatory={ctx.value.status == "Finished"} />
        </div>
      </div>
      {type == "MacroRole" && (!isTalent || is(ctx.value.user, AuthClient.currentUser())) && <SimpleHtmlEditor ctx={ctx.subCtx(s => s.letterOfApplication)} mandatory />}

    </div>
  );
}
