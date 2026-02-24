import * as React from 'react'
import { AutoLine, TypeContext } from '@framework/Lines'
import { StatusReportEntity } from '../../Meros.StatusReport/Meros.StatusReport'
import StackedProgressBar from '../../Meros.Project/Templates/StackedProgressBar'
import { toNumberFormat } from '@framework/Reflection'
import { getMixin } from '@framework/Signum.Entities'
import { StatusReportFinancialMixin, FinancialMessage } from '../Meros.Financials'

export function StatusReportFinancialData(p: { ctx: TypeContext<StatusReportEntity> }) {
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
          <AutoLine ctx={ctx.subCtx(StatusReportFinancialMixin).subCtx(s => s.totalRevenue)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(StatusReportFinancialMixin).subCtx(s => s.totalExpenditure)} />
        </div>
      </div>
      <div className="row mt-2">
        <div className="col-sm-12">
          <label>{FinancialMessage.Utilization.niceToString()}</label>
          <StackedProgressBar 
            maxValue={totalRevenue} 
            values={[{ 
              forgroundValue: totalExpenditure, 
              backgroundValue: totalExpenditure, 
              color: utilizationPercent > 1 ? "danger" : utilizationPercent > 0.9 ? "warning" : "info" 
            }]}
          />
          <div className="text-center mt-1">
            <small>{toNumberFormat("p").format(utilizationPercent)}</small>
          </div>
        </div>
      </div>
    </>
  );
}
