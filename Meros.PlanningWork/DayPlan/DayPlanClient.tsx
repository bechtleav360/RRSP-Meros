import { RouteObject } from 'react-router'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { AzureADAuthenticator } from '../../../Framework/Extensions/Signum.Authorization.AzureAD/AzureADAuthenticator';
import { DayPlanEntity, ResourcePlanRequest } from './Meros.PlanningWork.DayPlan';
import { MemberEntity } from '../../Meros.Project/Meros.Project';
import { Lite, liteKey } from '@framework/Signum.Entities';
import { BaseClient } from '../../Meros.PlanningProject/Base/BaseClient';
import { Finder } from '@framework/Finder';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { UserWorkLogMixin } from '../../Meros.WorkLogs/Meros.WorkLogs';
import { QueryString } from '@framework/QueryString';


export namespace DayPlanClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/ResourcePlanning", element: <ImportComponent onImport={() => import("./ResourcePlanningPage")} /> });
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

  export function userQueryUrl(user?: Lite<UserEntity>, startDate?: string, endDate?: string): string {

    return `/userPlanning/${user?.id ?? ""}?` + QueryString.stringify({ startDate, endDate });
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
      });
  }

  export namespace API {

    export function syncOutlookVacations(token: string): Promise<string | null> {
      return ajaxPost({ url: `/api/planning/syncOutlookVacations` }, token);
    }

    export function hideProjectForPlanning(projectMember: Lite<MemberEntity>): Promise<void> {
      return ajaxPost({ url: `/api/planning/hideProjectForPlanning` }, projectMember);
    }

    export function showProjectForPlanning(projectMember: Lite<MemberEntity>): Promise<void> {
      return ajaxPost({ url: `/api/planning/showProjectForPlanning` }, projectMember);
    }

    export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
      return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    }

    export function savePlans(request: SavePlanRequest): Promise<void> {
      return ajaxPost({ url: "/api/planning/savePlans" }, request);
    }

       export function savePlansUser(request: SavePlansUserRequest): Promise<DayPlanEntity[]> {
    return ajaxPost({ url: "/api/planning/savePlansUser" }, request);
  }

    export function exportPlansToExcel(request: SavePlanRequest): void {
      ajaxPostRaw({ url: "/api/planning/exportPlansToExcel" }, request)
        .then(response => saveFile(response));
    }
  }
}

interface SavePlanRequest {
  model: ResourcePlanRequest;
  plans: Array<DayPlanEntity>;
}

interface SavePlansUserRequest {
  user: Lite<UserEntity>;
  plans: Array<DayPlanEntity>;
}

