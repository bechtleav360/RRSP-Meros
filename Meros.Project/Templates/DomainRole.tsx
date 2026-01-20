import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, CheckboxLine } from '@framework/Lines';
import { DomainRoleEntity, DomainRoleMessage } from '../Meros.Project';
import { useAPI, useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { DomainRoleOptions, ProjectClient } from '../ProjectClient';
import { TypeAllowedBasic } from '../../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules';

export default function DomainRole(p: { ctx: TypeContext<DomainRoleEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();

  const [showAffectedEntities, setShowAffectedEntities] = React.useState<boolean>(false);  

  const accessLevelData = useAPI(() => ProjectClient.API.getAccessLevelHelp(), []);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.name)} />
          <EntityLine ctx={ctx.subCtx(b => b.minumumUserRole)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.level)} onChange={() => {
            Object.values(DomainRoleOptions.accessRules)
              .filter(a => !a.isCompatible(ctx.value))
              .forEach(a => a.clean(ctx.value));
            forceUpdate();
          }} />
          <EntityLine ctx={ctx.subCtx(b => b.onlyFor)} create={false} />
        </div>
      </div>
      <fieldset>
        <legend>{DomainRoleMessage.ModulesAccessLevel.niceToString()}</legend>
        {Object.entries(DomainRoleOptions.accessRules)
          .filter(([pr, a]) => a.isCompatible(ctx.value))
          .map(([pr, a]) => React.cloneElement(a.render(ctx, accessLevelData), { key: pr }))
        }
      </fieldset>
      <fieldset>
        <legend>{DomainRoleMessage.AccessLevelLegend.niceToString()}:</legend>
        {TypeAllowedBasic.niceToString("None")}: {TypeAllowedBasic.niceToString("None")[0]}<br/>
        {TypeAllowedBasic.niceToString("Read")}: {TypeAllowedBasic.niceToString("Read")[0]}<br />
        {TypeAllowedBasic.niceToString("Write")}: {TypeAllowedBasic.niceToString("Write")[0]}<br />
        {DomainRoleMessage.NotDefined.niceToString()}: ND<br />
      </fieldset>
    </div>
  );
}

