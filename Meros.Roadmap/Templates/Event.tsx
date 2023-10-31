import * as React from 'react'
import { EntityLine, TypeContext, AutoLine, TextBoxLine, TextAreaLine } from '@framework/Lines'
import { EventEntity, EventLiteModel } from '../Meros.Roadmap';
import * as Finder from "@framework/Finder"
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ProjectProtocolMixin } from '../../Meros.Protocol/Meros.Protocol';
import { DecryptCtx, LockedLine, UnlockedButton } from '../../Meros.Protocol/Cryptography';
import { JavascriptMessage, toLite, toLiteFat } from '@framework/Signum.Entities';

export default function Event(p: { ctx: TypeContext<EventEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  var isEncrypted = Finder.useInDB(ctx.value.project, ProjectEntity.token(p => p.entity.enableEncryption), [ctx.value.project]);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.project)} readOnly />
          <DecryptCtx
            ctx={ctx.subCtx(r => r.name)}
            encryptedProject={isEncrypted ? ctx.value.project : null}
            children={opt => {
              if (opt.isLoading)
                return <>{JavascriptMessage.loading.niceToString()}</>;
              return (opt.ctx ? <TextBoxLine ctx={opt.ctx}
                extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
              /> : <LockedLine ctx={ctx.subCtx(r => r.name)} project={ctx.value.project} />);
            }} /> 
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.date)} />
          <AutoLine ctx={ctx.subCtx(r => r.color)} />
        </div>
      </div>
      <DecryptCtx
        ctx={ctx.subCtx(r => r.description)}
        encryptedProject={isEncrypted ? ctx.value.project : null}
        children={opt => {
          if (opt.isLoading)
            return <>{JavascriptMessage.loading.niceToString()}</>;
          return (opt.ctx ? <TextAreaLine ctx={opt.ctx} labelColumns={2}
            extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
          /> : <LockedLine ctx={ctx.subCtx(r => r.description, { labelColumns:2 })} project={ctx.value.project} />);
        }} /> 
    </div>
  );
}

