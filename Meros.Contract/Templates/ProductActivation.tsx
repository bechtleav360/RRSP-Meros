import * as React from 'react'
import { AutoLine, TypeContext } from '@framework/Lines'
import { ProductActivationEntity } from '../Meros.Contract';

export default function ProductActivation(p: { ctx: TypeContext<ProductActivationEntity>}): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div className="row">
      <div className="col-sm-12">
        <AutoLine ctx={ctxBasic.subCtx(a => a.product)} mandatory />
        <AutoLine ctx={ctxBasic.subCtx(a => a.key)} mandatory />
        <AutoLine ctx={ctxBasic.subCtx(a => a.users)} />
      </div>
    </div>
  );
}
