import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, ValueLine } from '@framework/Lines'
import { StatementOfWorkModel } from '../Meros.StatementOfWork';

export default function SOWModel(p: { ctx: TypeContext<StatementOfWorkModel> }) {

  var ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 4 },);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.customer)} />
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.numberOfUsers)} />
        </div>
      </div>
      <EntityStrip ctx={ctx.subCtx(s => s.requiredServices)} vertical labelColumns={2} />
    </div>
  );
}

