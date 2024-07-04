import * as React from 'react'
import { EntityLine, TypeContext, AutoLine } from '@framework/Lines'
import { DocumentQMCommentEntity } from '../Meros.ISO';

export default function DocumentQMComment(p: { ctx: TypeContext<DocumentQMCommentEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(c => c.document)} readOnly />
          <EntityLine ctx={ctx.subCtx(c => c.user)} readOnly />
          <AutoLine ctx={ctx.subCtx(c => c.date)} readOnly />
        </div>
        <div className="col-sm-6">
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(c => c.text, { labelColumns: 2 })} />
    </div>
  );
}
