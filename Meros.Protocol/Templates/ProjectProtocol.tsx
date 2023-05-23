import * as React from 'react'
import { TypeContext, EntityStrip, ValueLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProjectMessage, ProtocolAccess } from '../../Meros.Project/Meros.Project';
import { getMixin, toLite } from '@framework/Signum.Entities';
import { MeetingProtocolEntity, MeetingProtocolOperation, ProjectProtocolMixin, ProtocolPointEntity, ProtocolPointSubjectEntity } from '../Meros.Protocol';
import { getEncryptedSecret } from '../Cryptography';
import { OperationButton } from '@framework/Operations/EntityOperations';
import { EntityOperationContext } from '@framework/Operations';


export default function ProjectProtocol(p: { ctx: TypeContext<ProjectEntity>, protocolAccess: ProtocolAccess }) {
  var ctx = p.ctx;

  return (<>
    <h3>{MeetingProtocolEntity.nicePluralName()}</h3>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={p.protocolAccess == "Write"}
      findOptions={{ queryName: MeetingProtocolEntity, filterOptions: [{ token: MeetingProtocolEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={p.protocolAccess == "Write"}
      findOptions={{ queryName: ProtocolPointEntity, filterOptions: [{ token: ProtocolPointEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={p.protocolAccess == "Write"}
      findOptions={{ queryName: ProtocolPointSubjectEntity, filterOptions: [{ token: ProtocolPointSubjectEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
  </>);
}

export function ProjectProtocolOption(p: { ctx: TypeContext<ProjectEntity>, protocolAccess: ProtocolAccess, hasProtocol: boolean}) {
  var ctx = p.ctx;
  var protocolMixin = getMixin(ctx.value, ProjectProtocolMixin);

  return (<fieldset>
    <legend>
      <ValueLine
        ctx={ctx.subCtx(ProjectProtocolMixin).subCtx(p => p.encryptMeetingProtocols)}
        inlineCheckbox="block"
        readOnly={p.hasProtocol ? true : undefined}
        onChange={e => {
          if (e.newValue) {
            getEncryptedSecret(toLite(ctx.value)).then(secret => {
              if (secret != undefined) {
                protocolMixin.encryptedSecret = secret;
                ctx.value.modified = true;
              }
            });
          }
          else {
            protocolMixin.encryptedSecret = null;
            ctx.value.modified = true;
          }
        }}
      />
    </legend>
    <SearchValueLine ctx={ctx}
      deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: MeetingProtocolEntity, filterOptions: [{ token: MeetingProtocolEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    {protocolMixin.encryptMeetingProtocols && <OperationButton size="sm" eoc={EntityOperationContext.fromTypeContext(ctx, MeetingProtocolOperation.ChangeEncryptionPassword)} />}
  </fieldset>);
}
