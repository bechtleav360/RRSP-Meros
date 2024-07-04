import * as React from 'react'
import { EntityStrip, EntityTable, TypeContext, AutoLine } from '@framework/Lines'
import { ISODocumentSettingEntity } from '../Meros.ISO';

export default function ISODocumentSetting(p: { ctx: TypeContext<ISODocumentSettingEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(n => n.type)} />
      <EntityTable ctx={ctx.subCtx(n => n.documents)} />
    </div>
  );
}

