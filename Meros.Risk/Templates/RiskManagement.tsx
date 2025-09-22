import * as React from 'react'
import { EntityLine, TypeContext, AutoLine } from '@framework/Lines';
import { RiskManagementEmbedded } from '../Meros.Risk';

export default function RiskManagement(p: { ctx: TypeContext<RiskManagementEmbedded> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  return (
    <div style={{ overflowX: 'hidden' }}>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.riskManager)} />
          <AutoLine ctx={ctx.subCtx(a => a.overallValue)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.riskCategoryTable)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.chanceCategoryTable)} mandatory />
        </div>
      </div>
    </div>
  );
}

