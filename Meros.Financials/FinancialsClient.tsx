import { RouteObject } from 'react-router'
import { ImportComponent } from '@framework/ImportComponent'
import { ExpenditureEntity, RevenueEntity, StatusReportFinancialOperation } from './Meros.Financials';
import { IDomainEntity, ProjectEntity } from '../Meros.Project/Meros.Project';
import { Lite, liteKey } from '../../Framework/Signum/React/Signum.Entities';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { ajaxGet } from '../../Framework/Signum/React/Services';
import { StatusReportEntity } from '../Meros.StatusReport/Meros.StatusReport';
import * as React from 'react';
import { StatusReportFinancialData } from './Templates/StatusReportFinancialData';
import { TypeContext } from '../../Framework/Signum/React/Lines';
import { StatusReportClient } from '../Meros.StatusReport/StatusReportClient';
import { EntityOperationSettings, Operations } from '../../Framework/Signum/React/Operations';
import { toNumberFormat } from '@framework/Reflection';

export namespace FinancialsClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/FinanceManagement/:domainKey", element: <ImportComponent onImport={() => import("./Templates/FinanceManagement")} /> });
    Navigator.addSettings(new EntitySettings(RevenueEntity, a => import('./Templates/Revenue')));
    Navigator.addSettings(new EntitySettings(ExpenditureEntity, a => import('./Templates/Expenditure')));

    Operations.addSettings(new EntityOperationSettings(StatusReportFinancialOperation.UpdateFinancialData, {
      isVisible: e => RevenueEntity.tryTypeInfo() != null,
      icon: 'euro-sign'
    }));

    Finder.addSettings({ queryName: RevenueEntity, defaultAggregates: [{ token: RevenueEntity.token(a => a.amount).sum() }] });
    Finder.addSettings({ queryName: ExpenditureEntity, defaultAggregates: [{ token: ExpenditureEntity.token(a => a.amount).sum() }] });

    StatusReportClient.Options.Financial = (ctx: TypeContext<StatusReportEntity>) => <StatusReportFinancialData ctx={ctx} />;

    Finder.formatRules.push({
      name: "FinancialInfoDTO",
      isApplicable: qt => qt.type.name == "FinancialInfoDTO",
      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          const ct = cell as { totalRevenue: number, totalExpenditure: number };
          var formatter = toNumberFormat("K0");
          const percentage = ct.totalRevenue > 0 ? (ct.totalExpenditure / ct.totalRevenue) * 100 : 0;
          return cell ? <div className="progress" style={{ height: 18 }} title={toNumberFormat("P").format(ct.totalRevenue > 0 ? ct.totalExpenditure / ct.totalRevenue : 0)}>
            <div className="progress-bar" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} style={{
              width: `${percentage}%`,
              fontSize: 12,
              backgroundColor: ct.totalExpenditure < 0 ? 'red' : percentage > 100 ? 'purple' : '#2266ff'
            }} >{percentage > 50 ? `${formatter.format(ct.totalExpenditure)}/${formatter.format(ct.totalRevenue)}` : null}</div>{percentage <= 50 ? <div style={{ marginLeft: 5 }}>{`${formatter.format(ct.totalExpenditure)}/${formatter.format(ct.totalRevenue)}`}</div> : null}
          </div> : undefined
        }, false, "centered-cell");
      }
    });
  }

  export function getFinancialsUrl(p: Lite<ProjectEntity>) {
    return `/FinanceManagement/${liteKey(p)}`
  }
  
  export namespace API {
    export function getFinancialInfos(litekey: string): Promise<FinancialInfo[]> {
      return ajaxGet({ url: `/api/finance/getFinancialInfos/${litekey}` });
    }
  }
}

export interface FinancialInfo {
  lite: Lite<IDomainEntity>;
  parent?: Lite<IDomainEntity>;
  revenues: RevenueEntity[];
  expenditures: ExpenditureEntity[];
}
