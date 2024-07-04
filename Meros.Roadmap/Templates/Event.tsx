import * as React from 'react'
import { EntityLine, TypeContext, AutoLine, TextBoxLine, TextAreaLine } from '@framework/Lines'
import { EventEntity } from '../Meros.Roadmap';
import { Finder } from "@framework/Finder"
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ProjectProtocolMixin } from '../../Meros.Protocol/Meros.Protocol';
import { DecryptCtx, LockedLine, UnlockedButton } from '../../Meros.Project/Cryptography';
import { JavascriptMessage, toLite, toLiteFat } from '@framework/Signum.Entities';

export default function Event(p: { ctx: TypeContext<EventEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.project)} readOnly />
          {ctx.value.project && <DecryptCtx
            onlySetOnBlur
            ctx={ctx.subCtx(r => r.name)}
            project={ctx.value.project}
            children={opt => {
              if (opt.isLoading)
                return <>{JavascriptMessage.loading.niceToString()}</>;
              return (opt.ctx ? <TextBoxLine ctx={opt.ctx} valueHtmlAttributes={{ onBlur: opt.onBlur }}
                extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
              /> : <LockedLine ctx={ctx.subCtx(r => r.name)} project={ctx.value.project} />);
            }} />}
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.date)} />
          <AutoLine ctx={ctx.subCtx(r => r.color)} />
        </div>
      </div>
      {ctx.value.project && <DecryptCtx
        onlySetOnBlur
        ctx={ctx.subCtx(r => r.description)}
        project={ctx.value.project}
        children={opt => {
          if (opt.isLoading)
            return <>{JavascriptMessage.loading.niceToString()}</>;
          return (opt.ctx ? <TextAreaLine ctx={opt.ctx} labelColumns={2} valueHtmlAttributes={{ onBlur: opt.onBlur }}
            extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
          /> : <LockedLine ctx={ctx.subCtx(r => r.description, { labelColumns: 2 })} project={ctx.value.project} />);
        }} />}
    </div>
  );
}

