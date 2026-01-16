import { RouteObject } from 'react-router'
import { ImportComponent } from '@framework/ImportComponent'
import { DomainRoleOptions } from '../Meros.Project/ProjectClient';
import { DomainRoleFinancialMixin, ExpenditureEntity, RevenueEntity } from './Meros.Financials';
import { IDomainEntity, PortfolioEntity, ProgramEntity, ProjectEntity } from '../Meros.Project/Meros.Project';
import { Lite, liteKey } from '../../Framework/Signum/React/Signum.Entities';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { ajaxGet } from '../../Framework/Signum/React/Services';

export namespace FinancialsClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/FinanceManagement/:domainKey", element: <ImportComponent onImport={() => import("./Templates/FinanceManagement")} /> });
    Navigator.addSettings(new EntitySettings(RevenueEntity, a => import('./Templates/Revenue')));
    Navigator.addSettings(new EntitySettings(ExpenditureEntity, a => import('./Templates/Expenditure')));

    Finder.addSettings({ queryName: RevenueEntity, defaultAggregates: [{ token: RevenueEntity.token(a => a.amount).sum() }] });
    Finder.addSettings({ queryName: ExpenditureEntity, defaultAggregates: [{ token: ExpenditureEntity.token(a => a.amount).sum() }] });

    DomainRoleOptions.registerMixin(DomainRoleFinancialMixin, b => b.financial, ['Portfolio', 'Program', 'Project']);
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
