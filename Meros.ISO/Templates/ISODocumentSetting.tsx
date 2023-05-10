import * as React from 'react'
import { EntityStrip, EntityTable, TypeContext, ValueLine } from '@framework/Lines'
import { ISODocumentSettingEntity } from '../Agile360.ProMT';

export default function ISODocumentSetting(p: { ctx: TypeContext<ISODocumentSettingEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  
  return (
    <div>
      <ValueLine ctx={ctx.subCtx(n => n.type)} />
      <EntityTable ctx={ctx.subCtx(n => n.documents)} />
    </div>
  );
}

