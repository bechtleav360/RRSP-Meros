import { RouteObject } from 'react-router'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { AzureADAuthenticator } from '../../../Framework/Extensions/Signum.Authorization.AzureAD/AzureADAuthenticator';
import { DayPlanEntity, UserPlanningRequest, OverviewPlanRequest } from './Meros.PlanningWork.DayPlan';
import { MemberEntity, IDomainEntity,ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Lite, liteKey } from '@framework/Signum.Entities';
import { BaseClient } from '../../Meros.PlanningProject/Base/BaseClient';
import { Finder } from '@framework/Finder';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { DomainWorkLogMixin,
UserWorkLogMixin } from '../../Meros.WorkLogs/Meros.WorkLogs';
import { QueryString } from '@framework/QueryString';
import { OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';


export namespace DayPlanClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/WorkLoad", element: <ImportComponent onImport={() => import("./WorkLoadPage")} /> });
    options.routes.push({ path: "/userPlanning/:userId?", element: <ImportComponent onImport={() => import("./UserPlanningPage")} /> });

    BaseClient.getWorkHoursPerDay = async users => {

      var rows = await Finder.getResultTableTyped({
        queryName: UserEntity,
        filterOptions: [
          { token: UserEntity.token(a => a.entity), operation: 'IsIn', value: [...users] },
        ]
      },
        {
          entity: UserEntity.token(a => a.entity),
          averageWorkDay: UserEntity.token(a => a.entity).mixin(UserWorkLogMixin).append(u => u.contract?.entity?.averageWorkDay)
        });

      return rows.toObject(r => liteKey(r.entity), r => r.averageWorkDay ?? 8);
    }
  }

  export function userQueryUrl(user?: Lite<UserEntity>, startDate?: string, endDate?: string, selected?: {min: string, max: string}): string {

    return `/userPlanning/${user?.id ?? ""}?` + QueryString.stringify({
      startDate, endDate, 
      selectedMin: selected?.min, 
      selectedMax: selected?.max });
  }

  export function syncOutlookEvents(): null | undefined {

    if (AzureADAuthenticator.getCurrentMsalAccount() == null) {
      console.log("No MSAL account. Sync Outlook vacations skipped");
      return null;
    }

    AzureADAuthenticator.getAccessToken()
      .then(at => API.syncOutlookVacations(at))
      .then(message => {
        console.log(message);
      }, error => {
        console.error(error);
      });
  }

  const typicalOrderTypeCache: Record<string, OrderPositionType> = {};

  export async function getTypicalOrderTypes(domains: Lite<IDomainEntity>[]): Promise<Record<string, OrderPositionType>> {
    if (domains.length === 0)
      return {};

    // Filter out domains that are already in cache
    const uncachedDomains = domains.filter(d => !(liteKey(d) in typicalOrderTypeCache));

    // If all domains are cached, return from cache
    if (uncachedDomains.length === 0) {
      return domains.toObject(d => liteKey(d), d => typicalOrderTypeCache[liteKey(d)]);
    }

    // Query only uncached domains
    const list = uncachedDomains.groupBy(a => a.EntityType).map(gr =>
      Finder.getResultTableTyped({
        queryName: gr.key,
        filterOptions: [
          { token: "Entity", operation: 'IsIn', value: gr.elements },
        ],
      },
        {
          domain: "Entity",
          typicalOrderType: ProjectEntity.token(a => a.entity).mixin(DomainWorkLogMixin).append(a => a.typicalOrderType)
        }));

    const results = await Promise.all(list).then(results => results.flat());

    // Update cache with new results
    results.forEach(r => {
      typicalOrderTypeCache[liteKey(r.domain as Lite<IDomainEntity>)] = r.typicalOrderType;
    });

    // Return combined results from cache
    return domains.toObject(d => liteKey(d), d => typicalOrderTypeCache[liteKey(d)]);
  }

  export namespace API {

    export function syncOutlookVacations(token: string): Promise<string | null> {
      return ajaxPost({ url: `/api/planning/syncOutlookVacations` }, token);
    }

    export function usersPlans(model: UserPlanningRequest): Promise<Array<DayPlanEntity>> {
      return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    }

    export function overviewPlans(model: OverviewPlanRequest): Promise<OverviewPlanResponse> {
      return ajaxPost({ url: "/api/planning/overviewPlans" }, model);
    }

    export function savePlansUser(request: SavePlansUserRequest): Promise<DayPlanEntity[]> {
      return ajaxPost({ url: "/api/planning/savePlansUser" }, request);
    }
  }
}

interface SavePlansUserRequest {
  user: Lite<UserEntity>;
  plans: Array<DayPlanEntity>;
}

export interface OverviewPlanResponse {
  domains: DomainWithType[];
  plans: UserPlanningResponse[];
}

export interface DomainWithType {
  domain: Lite<IDomainEntity>;
  typicalOrderType: OrderPositionType;
}

export interface UserPlanningResponse {
  user: Lite<UserEntity>;
  times: { [date: string]: TimeResponse };
}

export interface TimeResponse {
  outlookAbsenceTime?: number;
  otherAbsenceTime?: number;
  openForWorkTime?: number;
  domainTimes?: { [domain: string]: number };
}

