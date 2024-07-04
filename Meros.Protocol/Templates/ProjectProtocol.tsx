import * as React from 'react'
import { TypeContext, CheckboxLine, ChangeEvent } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProtocolAccess } from '../../Meros.Project/Meros.Project';
import { getMixin, toLite } from '@framework/Signum.Entities';
import { MeetingProtocolEntity, ProjectProtocolMixin, ProtocolPointEntity } from '../Meros.Protocol';


export default function ProjectProtocol(p: { ctx: TypeContext<ProjectEntity>, protocolAccess: ProtocolAccess }): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{MeetingProtocolEntity.nicePluralName()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={p.protocolAccess == "Write"}
      findOptions={{ queryName: MeetingProtocolEntity, filterOptions: [{ token: MeetingProtocolEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={p.protocolAccess == "Write"}
      findOptions={{ queryName: ProtocolPointEntity, filterOptions: [{ token: ProtocolPointEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
  </fieldset>);
}
