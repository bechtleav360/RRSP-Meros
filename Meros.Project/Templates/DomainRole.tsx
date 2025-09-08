import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, PropertyRoute } from '@framework/Lines';
import { AccessLevel, DomainRoleEntity, DomainRoleMessage } from '../Meros.Project';
import { useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { Entity } from '../../../Framework/Signum/React/Signum.Entities';
import { Dic } from '../../../Framework/Signum/React/Globals';
import { getTypeInfos } from '@framework/Reflection';
import { DomainRoleOptions } from '../ProjectClient';

export default function DomainRole(p: { ctx: TypeContext<DomainRoleEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.level)} onChange={() => {
            Object.values(DomainRoleOptions.accessRules)
              .filter(a => !a.isCompatible(ctx.value))
              .forEach(a => a.clean(ctx.value))
          }} />
          <EntityLine ctx={ctx.subCtx(b => b.onlyFor)} create={false} />
        </div>
      </div>
      <fieldset>
        <legend>{DomainRoleMessage.ModulesAccessLevel.niceToString()}</legend>
        {Object.entries(DomainRoleOptions.accessRules)
          .filter(([pr, a]) => a.isCompatible(ctx.value))
          .map(([pr, a]) => React.cloneElement(a.render(ctx), { key: pr }))
        }
      </fieldset>
    </div>
  );
}

