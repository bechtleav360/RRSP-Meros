import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { StatusReportEntity } from '../../Meros.StatusReport/Meros.StatusReport'
import StackedProgressBar from '../../Meros.Project/Templates/StackedProgressBar'
import { toNumberFormat } from '@framework/Reflection'
import { getMixin } from '@framework/Signum.Entities'
import { StatusReportFinancialMixin, FinancialMessage } from '../Meros.Financials'

export function StatusReportFinancialData(p: { ctx: TypeContext<StatusReportEntity> }) {
  var ctx = p.ctx;
  
  var mixin = getMixin(ctx.value, StatusReportFinancialMixin);
  
  if (!mixin || (mixin.totalRevenue == null && mixin.totalExpenditure == null))
    return null;

  const totalRevenue = mixin.totalRevenue ?? 0;
  const totalExpenditure = mixin.totalExpenditure ?? 0;
  const utilizationPercent = totalRevenue > 0 ? totalExpenditure / totalRevenue : 0;

  return (
    <>
      <div className="row">
        <div className="col-sm-6">
          <label>{FinancialMessage.TotalRevenue.niceToString()}</label>
          <div>{toNumberFormat("C").format(totalRevenue)}</div>
        </div>
        <div className="col-sm-6">
          <label>{FinancialMessage.TotalExpenditure.niceToString()}</label>
          <div>{toNumberFormat("C").format(totalExpenditure)}</div>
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
