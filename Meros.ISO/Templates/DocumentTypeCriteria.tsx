import * as React from 'react'
import { EntityLine, TypeContext, AutoLine } from '@framework/Lines'
import { toAbsoluteUrl } from '@framework/AppContext';
import { useForceUpdate } from '@framework/Hooks';
import { DocumentQMMessage, DocumentTypeCriteriaEntity } from '../Meros.ISO';

export default function DocumentTypeCriteria(p: { ctx: TypeContext<DocumentTypeCriteriaEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(n => n.documentType)} />
      <AutoLine ctx={ctx.subCtx(n => n.name)} />
      <AutoLine ctx={ctx.subCtx(n => n.description)} />
      <AutoLine ctx={ctx.subCtx(n => n.link)} onChange={forceUpdate} 
        helpText={ctx.value.link && <a href={toAbsoluteUrl(ctx.value.link)}>{DocumentQMMessage.OpenLink.niceToString()}</a>}
      />
    </div>
  );
}

