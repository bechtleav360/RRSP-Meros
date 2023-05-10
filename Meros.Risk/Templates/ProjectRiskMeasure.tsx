import * as React from 'react'
import { TypeContext, ValueLine } from '@framework/Lines';
import { ProjectRiskEntity, ProjectRiskMeasureEmbedded, ProjectRiskMessage } from '../Agile360.ProMT';
import { SearchValueLine } from '@framework/Search';

export default function ProjectRiskMeasure(p: { ctx: TypeContext<ProjectRiskMeasureEmbedded>, riskCtx: TypeContext<ProjectRiskEntity>, isPreventive: boolean }) {
  var ctx = p.ctx;

  return (
    <div>
      <ValueLine ctx={ctx.subCtx(c => c.measureDescription)} />
      <ValueLine ctx={ctx.subCtx(c => c.reducedRiskValue)} />
      <SearchValueLine
        label={ProjectRiskMessage.ReducedRiskPercent.niceToString()}
        ctx={p.riskCtx}
        valueToken={ProjectRiskEntity.token(r => r.entity).expression(p.isPreventive ? "PreventiveReducedRiskValuePercent" : "CorrectiveReducedRiskValuePercent")}
        deps={[p.riskCtx.frame!.refreshCount]}
      />
      <ValueLine ctx={ctx.subCtx(c => c.costsInPD)} />
    </div>
  );
}

