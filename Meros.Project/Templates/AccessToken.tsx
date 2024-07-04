import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { AccessTokenEntity } from '../Meros.Project';

export default function AccessToken(p: { ctx: TypeContext<AccessTokenEntity> }): React.JSX.Element {
  const ctx = p.ctx;
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(b => b.accessTokenType)} onChange={forceUpdate} />
      <EntityLine ctx={ctx.subCtx(b => b.project)} />
      <AutoLine ctx={ctx.subCtx(b => b.email)} mandatory />
      <AutoLine ctx={ctx.subCtx(b => b.personalAccessToken)} helpText={ <div>
          <a href="https://start.atlassian.com/" target="_blank">
            Go to Account Settings -&gt; Security -&gt; API token -&gt; Create API Token
          </a>
          <a href="https://docs.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate?view=azure-devops&tabs=preview-page" target="_blank">
            Go to docs.microsoft.com (it's enought with Scopes: Work Items - Read)
          </a>
        </div>
      } />
    </div>
  );
}
