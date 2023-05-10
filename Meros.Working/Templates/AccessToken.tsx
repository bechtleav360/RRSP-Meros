import * as React from 'react'
import { TypeContext, ValueLine, EntityLine } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { AccessTokenEntity } from '../../Global/Agile360.Global';

export default function AccessToken(p: { ctx: TypeContext<AccessTokenEntity> }) {
  const ctx = p.ctx;
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <ValueLine ctx={ctx.subCtx(b => b.accessTokenType)} onChange={forceUpdate} />
      <EntityLine ctx={ctx.subCtx(b => b.project)} />
      {(ctx.value.accessTokenType == "JIRA" || ctx.value.accessTokenType == "Confluence") && <ValueLine ctx={ctx.subCtx(b => b.email)} mandatory />}
      <ValueLine ctx={ctx.subCtx(b => b.personalAccessToken)} helpText={
        (ctx.value.accessTokenType == "JIRA" || ctx.value.accessTokenType == "Confluence") ?
          <a href="https://start.atlassian.com/" target="_blank">
            Go to Account Settings -&gt; Security -&gt; API token -&gt; Create API Token
          </a> :
          <a href="https://docs.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate?view=azure-devops&tabs=preview-page" target="_blank">
            Go to docs.microsoft.com (it's enought with Scopes: Work Items - Read)
          </a>} />
    </div>
  );
}
