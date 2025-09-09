import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { AccessTokenEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { AccessTokenProtocol, PushConfluenceEmbedded } from '../Meros.Protocol';

export default function ProjectPushConfluence(p: { ctx: TypeContext<PushConfluenceEmbedded> }): React.JSX.Element {
  var ctx = p.ctx;
  var proj = p.ctx.findParent(ProjectEntity);  
  
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(b => b.url)} />
      <AutoLine ctx={ctx.subCtx(b => b.spaceKey)} />
      <AutoLine ctx={ctx.subCtx(b => b.parentPageId)} />
      {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
        queryName: AccessTokenEntity, filterOptions:
          [
            {
              groupOperation: "Or", filters: [
                { token: AccessTokenEntity.token(a => a.project), operation: "EqualTo", value: proj },
                { token: AccessTokenEntity.token(a => a.project), operation: "EqualTo", value: null }
              ]
            },
            { token: AccessTokenEntity.token(a => a.accessTokenType), value: AccessTokenProtocol.Confluence }
          ],
      }} />}
    </div>
  );
}

export function ProgramPushConfluence(p: { ctx: TypeContext<PushConfluenceEmbedded> }): React.JSX.Element {
  var ctx = p.ctx;

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(b => b.url)} />
      <AutoLine ctx={ctx.subCtx(b => b.spaceKey)} />
      <AutoLine ctx={ctx.subCtx(b => b.parentPageId)} />
      {<SearchValueLine ctx={ctx} findOptions={{
        queryName: AccessTokenEntity, filterOptions:
          [
            { token: AccessTokenEntity.token(a => a.project), operation: "EqualTo", value: null },
            { token: AccessTokenEntity.token(a => a.accessTokenType), value: AccessTokenProtocol.Confluence }
          ],
      }} />}
    </div>
  );
}
