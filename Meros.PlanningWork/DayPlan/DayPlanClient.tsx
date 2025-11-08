import { RouteObject } from 'react-router'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { AzureADClient } from '../../../Framework/Extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { DayPlanEntity, ResourcePlanRequest } from './Meros.PlanningWork.DayPlan';
import { MemberEntity } from '../../Meros.Project/Meros.Project';
import { Lite } from '@framework/Signum.Entities';


export namespace DayPlanClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/ResourcePlanning", element: <ImportComponent onImport={() => import("./ResourcePlanningPage")} /> });
    options.routes.push({ path: "/WorkLoad", element: <ImportComponent onImport={() => import("./WorkLoadPage")} /> });

  }

  export function syncOutlookEvents(): null | undefined {

    if (AzureADClient.getMsalAccount() == null) {
      console.log("No MSAL account. Sync Outlook vacations skipped");
      return null;
    }

    AzureADClient.getAccessToken()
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


