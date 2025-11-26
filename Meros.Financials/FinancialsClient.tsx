import { RouteObject } from 'react-router'
import { ImportComponent } from '@framework/ImportComponent'
import { DomainRoleOptions } from '../Meros.Project/ProjectClient';
import { DomainRoleFinancialMixin, ExpenditureEntity, ForecastEntity, RevenueEntity } from './Meros.Financials';
import { ProjectEntity } from '../Meros.Project/Meros.Project';
import { Lite } from '../../Framework/Signum/React/Signum.Entities';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';


export namespace FinancialsClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/Financials/:projectId", element: <ImportComponent onImport={() => import("./Templates/FinancialsPage")} /> });
    Navigator.addSettings(new EntitySettings(RevenueEntity, a => import('./Templates/Revenue')));
    Navigator.addSettings(new EntitySettings(ExpenditureEntity, a => import('./Templates/Expenditure')));
    Navigator.addSettings(new EntitySettings(ForecastEntity, a => import('./Templates/Forecast')));

    Finder.addSettings({ queryName: RevenueEntity, defaultAggregates: [{ token: RevenueEntity.token(a => a.amount).sum() }] });
    Finder.addSettings({ queryName: ExpenditureEntity, defaultAggregates: [{ token: ExpenditureEntity.token(a => a.amount).sum() }] });
    Finder.addSettings({ queryName: ForecastEntity, defaultAggregates: [{ token: ForecastEntity.token(a => a.amount).sum() }] });

    DomainRoleOptions.registerMixin(DomainRoleFinancialMixin, b => b.financial, ForecastEntity.tryPropertyRoute(a => a.project));
  }

  export function getFinancialsUrl(p: Lite<ProjectEntity>) {
    return `/Financials/${p.id}`
  }
  
  export namespace API { 
    //export function getContactListTemplate(projectId: string): Promise<Lite<WordTemplateEntity> | null> {
    //  return ajaxGet({ url: `/api/promt/getContactListTemplate/${projectId}` });
    //}
  }
}
