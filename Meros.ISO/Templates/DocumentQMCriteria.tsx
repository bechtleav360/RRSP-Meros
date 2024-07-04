import * as React from 'react'
import { EntityLine, TypeContext, AutoLine } from '@framework/Lines'
import { toAbsoluteUrl } from '@framework/AppContext';
import { useForceUpdate } from '@framework/Hooks';
import { DocumentQMCriteriaEntity, DocumentQMMessage, DocumentTypeCriteriaEntity } from '../Meros.ISO';

export default function DocumentQMCriteria(p: { ctx: TypeContext<DocumentQMCriteriaEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(n => n.document)} />
      <AutoLine ctx={ctx.subCtx(n => n.name)} />
      <AutoLine ctx={ctx.subCtx(n => n.description)} />
      <AutoLine ctx={ctx.subCtx(n => n.link)} onChange={forceUpdate} 
        helpText={ctx.value.link && <a href={toAbsoluteUrl(ctx.value.link)}>{DocumentQMMessage.OpenLink.niceToString()}</a>}
      />
    </div>
  );
}

