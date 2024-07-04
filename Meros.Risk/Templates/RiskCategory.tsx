import * as React from 'react'
import { EntityLine, TypeContext, AutoLine } from '@framework/Lines';
import { RiskCategoryEntity } from '../Meros.Risk';

export default function RiskCategory(p: { ctx: TypeContext<RiskCategoryEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(c => c.table)} readOnly/>
      <AutoLine ctx={ctx.subCtx(c => c.name)} />
      <AutoLine ctx={ctx.subCtx(c => c.color)} />
      <AutoLine ctx={ctx.subCtx(c => c.fontColor)} />
    </div>
  );
}

