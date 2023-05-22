import * as React from 'react'
import { EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { toAbsoluteUrl } from '@framework/AppContext';
import { useForceUpdate } from '@framework/Hooks';
import { DocumentQMCriteriaEntity, DocumentQMMessage } from '../Meros.ISO';

export default function DocumentQM(p: { ctx: TypeContext<DocumentQMCriteriaEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(n => n.documentType)} />
      <ValueLine ctx={ctx.subCtx(n => n.name)} />
      <ValueLine ctx={ctx.subCtx(n => n.description)} />
      <ValueLine ctx={ctx.subCtx(n => n.link)} onChange={forceUpdate} 
        helpText={ctx.value.link && <a href={toAbsoluteUrl(ctx.value.link)}>{DocumentQMMessage.OpenLink.niceToString()}</a>}
      />
    </div>
  );
}

