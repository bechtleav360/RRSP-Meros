import { RouteObject } from 'react-router'
import { EntitySettings, Navigator } from '@framework/Navigator';
import { DomainResponsibilityEntity, DomainResponsibilityGroupEntity, MemberResponsibilityEntity } from './Meros.PortfolioExt.Responsabilities';
import { ImportComponent } from '@framework/ImportComponent';
import { ajaxGet } from '@framework/Services';
import { IDomainEntity } from '../../Meros.Project/Meros.Project';
import { Lite, liteKey } from '@framework/Signum.Entities';

export namespace ResponsabilitiesClient {

  export function start(options: { routes: RouteObject[] }): void {


    Navigator.addSettings(new EntitySettings(DomainResponsibilityEntity, m => import('./DomainResponsibility')));
    Navigator.addSettings(new EntitySettings(DomainResponsibilityGroupEntity, m => import('./DomainResponsibilityGroup')));
    Navigator.addSettings(new EntitySettings(MemberResponsibilityEntity, m => import('./MemberResponsibility')));

    options.routes.push({ path: "/domainOrganizationalChart/:domainKey", element: <ImportComponent onImport={() => import("./DomainOrganizationalChartPage")} /> });

  }

  export namespace API {

    export function getReportingParentsInfo(lite: Lite<IDomainEntity>): Promise<ReportingParentInfo[]> {
      return ajaxGet({ url: `/api/domain/reportingParents/${liteKey(lite)}` });
    }
  }
}

export interface ReportingParentInfo {
  parent: Lite<IDomainEntity>;
  name: string;
  responsible: string;
  directParent: boolean;
}
