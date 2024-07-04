import * as React from 'react'
import { AutoLine, TypeContext } from '@framework/Lines'
import { ContractDocumentEntity } from '../Meros.Contract';

export default function ContractDocument(p: { ctx: TypeContext<ContractDocumentEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-12">
          <AutoLine ctx={ctxBasic.subCtx(a => a.document)} />
        </div>
      </div>
    </div>
  );
}
