import * as React from 'react'
import { AutoLine, TypeContext } from '@framework/Lines'
import { StatusReportEntity } from '../../Meros.StatusReport/Meros.StatusReport'
import StackedProgressBar from '../../Meros.Project/Templates/StackedProgressBar'
import { toNumberFormat } from '@framework/Reflection'
import { getMixin } from '@framework/Signum.Entities'
import { StatusReportFinancialMixin, FinancialMessage } from '../Meros.Financials'
import { useForceUpdate } from '../../../Framework/Signum/React/Hooks'
import ProgressBar from '../../../Framework/Signum/React/Components/ProgressBar'

export function StatusReportFinancialData(p: { ctx: TypeContext<StatusReportEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  
  var mixin = getMixin(ctx.value, StatusReportFinancialMixin);
  
  if (!mixin)
    return null;

  const totalRevenue = mixin.totalRevenue ?? 0;
  const totalExpenditure = mixin.totalExpenditure ?? 0;
  const utilizationPercent = totalRevenue > 0 ? totalExpenditure / totalRevenue : 0;

  return (
    <>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(StatusReportFinancialMixin).subCtx(s => s.totalRevenue)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(StatusReportFinancialMixin).subCtx(s => s.totalExpenditure)} onChange={forceUpdate} />
        </div>
      </div>
      <div className="row mt-2">
        <div className="col-sm-12">
          <label>{FinancialMessage.Utilization.niceToString()}</label>
          <ProgressBar value={utilizationPercent} color={utilizationPercent > 1 ? 'danger' : 'success'} />
        </div>
      </div>
    </>
  );
}
