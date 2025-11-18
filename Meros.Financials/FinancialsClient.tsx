import { RouteObject } from 'react-router'
import { ImportComponent } from '@framework/ImportComponent'
import { DomainRoleOptions } from '../Meros.Project/ProjectClient';
import { DomainRoleFinancialMixin, ForecastEntity } from './Meros.Financials';
import { ProjectEntity } from '../Meros.Project/Meros.Project';
import { Lite } from '../../Framework/Signum/React/Signum.Entities';


export namespace FinancialsClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/Financials/:projectId", element: <ImportComponent onImport={() => import("./Templates/FinancialsPage")} /> });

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
