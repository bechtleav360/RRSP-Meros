import * as React from 'react'
import { TypeContext, CheckboxLine, ChangeEvent } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { AccessLevel, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { getMixin, toLite } from '@framework/Signum.Entities';
import { MeetingProtocolEntity, ProtocolPointEntity } from '../Meros.Protocol';
import { typeAllowedInDomain } from '@framework/Reflection'


export default function ProjectProtocol(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  var canCreate = !ctx.value.isNew && typeAllowedInDomain(MeetingProtocolEntity, toLite(ctx.value), true);

  return (<fieldset>
    <legend>{MeetingProtocolEntity.nicePluralName()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={canCreate ? true : undefined}
      findOptions={{ queryName: MeetingProtocolEntity, filterOptions: [{ token: MeetingProtocolEntity.token(a => a.domain), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={canCreate ? true : undefined}
      findOptions={{ queryName: ProtocolPointEntity, filterOptions: [{ token: ProtocolPointEntity.token(a => a.domain), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
  </fieldset>);
}
