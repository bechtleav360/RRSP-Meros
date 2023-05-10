import * as React from 'react'
import { TypeContext, ValueLine } from '@framework/Lines';
import { RiskLibraryEntity } from '../Agile360.ProMT';

export default function RiskTemplate(p: { ctx: TypeContext<RiskLibraryEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(b => b.title)} />
          <ValueLine ctx={ctx.subCtx(b => b.pESTELCategory)} />
          <ValueLine ctx={ctx.subCtx(b => b.impactOnTime)} />
          <ValueLine ctx={ctx.subCtx(b => b.impactOnBudget)} />
          <ValueLine ctx={ctx.subCtx(b => b.impactOnQuality)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(b => b.riskDescription)} />
          <ValueLine ctx={ctx.subCtx(b => b.causeDescription)} />
          <ValueLine ctx={ctx.subCtx(b => b.impactDescription)} />
          <ValueLine ctx={ctx.subCtx(b => b.preventiveMeasureDescription)} />
          <ValueLine ctx={ctx.subCtx(b => b.correctiveMeasureDescription)} />
        </div>
      </div>
    </div>
  );
}


