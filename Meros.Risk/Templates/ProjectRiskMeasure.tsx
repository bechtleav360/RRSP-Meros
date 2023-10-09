import * as React from 'react'
import { TypeContext, ValueLine } from '@framework/Lines';
import { SearchValueLine } from '@framework/Search';
import { ProjectRiskEntity, ProjectRiskMeasureEmbedded, ProjectRiskMessage } from '../Meros.Risk';
import { useForceUpdate } from '@framework/Hooks';
import { NumericTextBox, isDecimal } from '@framework/Lines/ValueLine';
import { toNumberFormat } from '@framework/Reflection';

export default function ProjectRiskMeasure(p: { ctx: TypeContext<ProjectRiskMeasureEmbedded>, riskCtx: TypeContext<ProjectRiskEntity>, overallValue: number, isPreventive: boolean }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;

  return (
    <div>
      <ValueLine ctx={ctx.subCtx(c => c.measureDescription)} />
      <ValueLine ctx={ctx.subCtx(c => c.reducedRiskValue)} onChange={forceUpdate} />
      <ReadOnlyNumber
        label={ProjectRiskMessage.ReducedRiskPercent.niceToString()}
        value={p.overallValue && ctx.value.reducedRiskValue ? ctx.value.reducedRiskValue / p.overallValue : 0}
        format="percent"
      />
      <ValueLine ctx={ctx.subCtx(c => c.costsInPD)} onChange={() => p.riskCtx.frame?.frameComponent.forceUpdate()} />
    </div>
  );
}

export function ReadOnlyNumber(p: { label: string, value: number, format: string, unit?: string }) {
  return (
    <div className="form-group form-group-sm row">
      <div className="col-sm-4">
        <label className="col-form-label col-form-label-sm">{p.label}</label>
      </div>
      <div className="col-sm-8">
        <div className="input-group input-group-sm">
        <input 
          readOnly={true}
          type="text"
          autoComplete="asdfasf" /*Not in https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill*/
          className="numeric form-control form-control-sm"
          value={toNumberFormat(p.format).format(p.value)}
        />
          {p.unit && <span className="input-group-text">{p.unit}</span>}
        </div>
      </div>
    </div>
  );
}
