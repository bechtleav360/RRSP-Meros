import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines';
import { RiskLibraryEntity } from '../Meros.Risk';

export default function RiskTemplate(p: { ctx: TypeContext<RiskLibraryEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.title)} />
          <AutoLine ctx={ctx.subCtx(b => b.pESTELCategory)} />
          <AutoLine ctx={ctx.subCtx(b => b.impactOnTime)} />
          <AutoLine ctx={ctx.subCtx(b => b.impactOnBudget)} />
          <AutoLine ctx={ctx.subCtx(b => b.impactOnQuality)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.riskDescription)} />
          <AutoLine ctx={ctx.subCtx(b => b.causeDescription)} />
          <AutoLine ctx={ctx.subCtx(b => b.impactDescription)} />
          <AutoLine ctx={ctx.subCtx(b => b.preventiveMeasureDescription)} />
          <AutoLine ctx={ctx.subCtx(b => b.correctiveMeasureDescription)} />
        </div>
      </div>
    </div>
  );
}


