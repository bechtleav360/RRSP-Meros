import * as React from 'react'
import { TypeContext, ValueLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { AccessTokenEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { AccessTokenProtocol, PushConfluenceEmbedded } from '../Meros.Protocol';

export default function PushConfluence(p: { ctx: TypeContext<PushConfluenceEmbedded> }) {
  var ctx = p.ctx;
  var proj = p.ctx.findParent(ProjectEntity);

  return (
    <div>
      <ValueLine ctx={ctx.subCtx(b => b.url)} />
      <ValueLine ctx={ctx.subCtx(b => b.spaceKey)} />
      <ValueLine ctx={ctx.subCtx(b => b.parentPageId)} />
      <SearchValueLine ctx={ctx} findOptions={{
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
      }} />
    </div>
  );
}

