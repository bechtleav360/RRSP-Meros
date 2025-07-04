import * as React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Constructor } from '@framework/Constructor'
import { Lite, getToString, newMListElement, toMList } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { classes } from '@framework/Globals';
import { CheckboxLine, FindOptionsAutocompleteConfig } from '@framework/Lines';
import { ajaxGet, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import { ImportComponent } from '@framework/ImportComponent'
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig'
import {
    AbsenceOverviewModel,
  AbsenceTimeEmailModel, AbsenceTimeEntity, AbsenceTimeOperation, AbsenceTimeState, DayPlanEntity, ProjectRASCIMatrixEntity,
  ProjectRASCIMatrixOperation, RASCIMatrixTemplateEntity, RASCIMatrixTemplateOperation, RASCIRoleEntity, ResourcePlanRequest,
  TaskAbsenceMixin
} from './Meros.Planning'
import { AzureADClient } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { PlanningGroupEntity, ProjectMemberEntity, ProjectMessage } from '../Meros.Project/Meros.Project'
import { getQueryKey } from '@framework/Reflection'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { TaskEntity } from '../Meros.Tasks/Meros.Tasks'
import { PSCClient } from './PSC/PSCClient'
import { BaseClient } from './Base/BaseClient'
import { WorkPackageClient } from './WorkPackage/WorkPackageClient'
import { BusinessCaseClient } from './BusinessCase/BusinessCaseClient'
import { PropertyRouteEntity } from '../../Framework/Signum/React/Signum.Basics'

export namespace PlanningClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.Planning", () => import("./Changelog"));
  
    options.routes.push({ path: "/ResourcePlanning", element: <ImportComponent onImport={() => import("./Templates/ResourcePlanningPage")} /> });
    options.routes.push({ path: "/AbsenceOverview", element: <ImportComponent onImport={() => import("./Templates/AbsenceOverviewPage")} /> });

    options.routes.push({ path: "/WorkLoad", element: <ImportComponent onImport={() => import("./Templates/WorkLoadPage")} /> });
  
    Navigator.addSettings(new EntitySettings(AbsenceTimeEntity, m => import('./Templates/AbsenceTime')));
    Navigator.addSettings(new EntitySettings(AbsenceTimeEmailModel, m => import('./Templates/AbsenceTimeEmail')));  
    Navigator.addSettings(new EntitySettings(RASCIMatrixTemplateEntity, m => import('./Templates/RasciMatrixTemplate'), {modalSize: 'xl'}));
    Navigator.addSettings(new EntitySettings(ProjectRASCIMatrixEntity, m => import('./Templates/ProjectRasciMatrix'), {modalSize: 'xl'}));
    Navigator.addSettings(new EntitySettings(RASCIRoleEntity, m => import('./Templates/RASCIRole')));
  
    Constructor.registerConstructor(ProjectRASCIMatrixEntity, async props => {
      var template = await Finder.find<RASCIMatrixTemplateEntity>({queryName: RASCIMatrixTemplateEntity});
      if (template == null)
        return ProjectRASCIMatrixEntity.New({project: props?.project});
  
      return await Operations.API.constructFromLite(template, ProjectRASCIMatrixOperation.CreateFromTemplate, props?.project);
    });
  
    Navigator.getSettings(PlanningGroupEntity)!.autocomplete = (fo, showType) => {
  
      var acc = new FindOptionsAutocompleteConfig({
        ...fo ?? { queryName: PlanningGroupEntity },
        columnOptions: [{ token: PlanningGroupEntity.token(a => a.entity.users).count() }],
        columnOptionsMode: "ReplaceAll",
        includeDefaultFilters: true,
      }, {
        requiresInitialLoad: true,
        customRenderItem: (row, table, hl) => <span style={{ wordBreak: "break-all", whiteSpace: "nowrap" }} title={getToString(row.entity)}>
          <span className={classes("user-circle", "group", "me-1")} style={{ color: "white", backgroundColor: "#444" }} title={UserEntity.niceCount(row.columns[0] as number)}>
            {row.columns[0]}
          </span>
          {hl.highlight(getToString(row.entity))}
          {showType && <TypeBadge entity={row.entity!} />}
        </span>,
      });
      return acc;
    }
    
    Navigator.getSettings(TaskEntity)!.overrideView((rep) => {
      rep.insertAfterLine(u => u.alwaysOnTop, ctx => [
        <CheckboxLine ctx={ctx.subCtx(TaskAbsenceMixin).subCtx(t => t.isBookableAsAbsenceTime)} inlineCheckbox="block" />
      ]);
    });
  
    Operations.addSettings(new EntityOperationSettings(RASCIMatrixTemplateOperation.Clone, {
      color: "info",
      icon: "clone",
      isVisible: e => false,
      contextual: { isVisible: e => true}
  
    }));
   
    Finder.addSettings({
      queryName: AbsenceTimeEntity,
      defaultFilters: [
        {
          pinned: { label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", row:0, column: 0 },
          groupOperation: "And",
          filters: [
            { token: AbsenceTimeEntity.token(a => a.state), operation: 'DistinctTo', value: AbsenceTimeState.value("Deleted") },
            { token: AbsenceTimeEntity.token(a => a.endDate), operation: 'GreaterThanOrEqual', value: DateTime.now() }
          ]        
        },
        {
          pinned: { label: () => ProjectMessage.OnlyForMe.niceToString(), active: "Checkbox_Checked", row: 0, column: 1 },
          token: AbsenceTimeEntity.token(a => a.user),
          value: AuthClient.currentUser()
        }
      ]
    });
  
    Operations.addSettings(new EntityOperationSettings(AbsenceTimeOperation.Delete, {
      color: "danger",
      icon: "trash"
    }));
  
    Operations.addSettings(new EntityOperationSettings(AbsenceTimeOperation.SendEmail, {
      hideOnCanExecute: true,
      icon: "envelope",
      onClick: async eoc => {
        var entity = await eoc.getEntity();

        var additionalRecipients = await getAdditionalRecipients(entity.user);

        Navigator.view(AbsenceTimeEmailModel.New({ user: entity.user, endDate: entity.endDate, additionalRecipients: toMList(additionalRecipients) }))
          .then(m => {
            if (m && m.accessToken) {
              Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, m)
                .then(() => Operations.notifySuccess());
            }
          })
      },
      contextual: {
        isVisible: () => false,
      },
      contextualFromMany: {
        isVisible: () => false,
      }
    }));
  
    Finder.formatRules.push({
      name: "PresentStatus",
  
      isApplicable: (qt, scl) => {
        if (qt == null)
          return false;
  
        if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(ProjectMemberEntity))
          return false;
  
        return qt.key == "Present";
      },
      formatter: qt => {
        return new Finder.CellFormatter((cell) => <span><FontAwesomeIcon icon={cell ? "user-xmark" : "check"} title={cell} /></span>, false, "centered-cell");
      }
    });  
  
    PSCClient.start(options);
    BaseClient.start(options);
    WorkPackageClient.start(options);
    BusinessCaseClient.start(options);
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
    export function usersAbsences(model: AbsenceOverviewModel): Promise<{ [key: string]: Array<UserAbsence> }> {
      return ajaxPost({ url: "/api/planning/usersAbsences" }, model);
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
  
    export function syncOutlookVacations(token: string): Promise<string | null> {
      return ajaxPost({ url: `/api/planning/syncOutlookVacations` }, token);
    }
  
    export function getAbsenceEmailRecipients(): Promise<string[] | null> {
      return ajaxGet({ url: "/api/planning/getAbsenceEmailRecipients/" });
    }
  
    export function exportRASCIToExcel(projectRasci: Lite<ProjectRASCIMatrixEntity>): Promise<void> {
      return ajaxPostRaw({ url: `/api/planning/exportRASCIToExcel` }, projectRasci)
        .then(response => saveFile(response));
    }

    export function getProjectCharterPropertyRoutes(): Promise<PropertyRouteEntity[] | null> {
      return ajaxGet({ url: "/api/planning/getProjectCharterPropertyRoutes" });
    }

    export function hideProjectForPlanning(projectMember: Lite<ProjectMemberEntity>): Promise<void> {
      return ajaxPost({ url: `/api/planning/hideProjectForPlanning` }, projectMember);
    }

    export function showProjectForPlanning(projectMember: Lite<ProjectMemberEntity>): Promise<void> {
      return ajaxPost({ url: `/api/planning/showProjectForPlanning` }, projectMember);
    }
  }
  
  interface SavePlanRequest {
    model: ResourcePlanRequest;
    plans: Array<DayPlanEntity>;
  }

  //Overriden in Starter
  export function getAdditionalRecipients(user: Lite<UserEntity>): Promise<Lite<UserEntity>[]> {
    return Promise.resolve([]);
  }
}

export interface UserAbsence {
  user: Lite<UserEntity>;
  date: string;
  isFullDay: boolean;
}
