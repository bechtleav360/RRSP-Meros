import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { ProjectPlanEntity, ProjectWorkPackageEntity, ProjectWorkPackageOperation, ProjectWorkPackageTemplateEntity, WorkPackageConfigurationEntity, WorkPackageMessage, WorkPackageSyncModel, WPSyncConfigurationEntity } from './Meros.Planning.WorkPackage';
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { Lite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ajaxGet, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { TypeContext } from '../../../Framework/Signum/React/Lines';
import WorkPackageSync from './Templates/WorkPackageSyncModel';
import * as AppContext from "@framework/AppContext"

export namespace WorkPackageClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/workPackageDiagramm/:projectId?", element: <ImportComponent onImport={() => import("./Templates/WorkPackageDiagramm")} /> });
    options.routes.push({ path: "/projectPlanner/:projectPlanId?", element: <ImportComponent onImport={() => import("./Templates/ProjectPlannerPage")} /> });

    Navigator.addSettings(new EntitySettings(ProjectWorkPackageEntity, m => import('./Templates/ProjectWorkPackage')));
    Navigator.addSettings(new EntitySettings(WorkPackageConfigurationEntity, m => import('./Templates/WorkPackageConfiguration')));
    Navigator.addSettings(new EntitySettings(ProjectWorkPackageTemplateEntity, m => import('./Templates/ProjectWorkPackageTemplate')));
    Navigator.addSettings(new EntitySettings(WPSyncConfigurationEntity, m => import('./Templates/WPSyncConfiguration')));

    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Generate, {
      icon: 'gear',
      color: 'warning'
    }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.CreateSibling, { isVisible: e => false }));
    //Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Save, { isVisible: e => false }));
    //Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Delete, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.SavePlanning, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.SyncWorkPackages,
      {
        isVisible: e => false,
        onClick: async eoc => {
          var model = await API.getConflicts(eoc.getLite());

          if (model.conflicts.length == 0) {
            Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, model).then(r => Operations.notifySuccess());
            return;
          }

          var result = await MessageModal.show({
            size: 'lg',
            buttons: 'ok_cancel',
            title: WorkPackageMessage.SelectSyncSource.niceToString(),
            message: <WorkPackageSync ctx={TypeContext.root(model)} />
          });
          if (result == 'ok')
            Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, model).then(r => Operations.notifySuccess());
        },
      }));

    Finder.addSettings({
      queryName: ProjectPlanEntity,
      formatters: {
        "Planner": new Finder.CellFormatter((val, ctx) => val && <a href="#" onClick={e => AppContext.pushOrOpenInTab(`/projectPlanner/${val}`, e)}>{WorkPackageMessage.Planner.niceToString()} </a>, true)
      },
    });
  }
  
  export namespace API {
    export function exportWorkPackagesToExcel(projectPlan: Lite<ProjectPlanEntity>): void {
      ajaxPostRaw({ url: `/api/wp/exportWorkPackagesToExcel` }, projectPlan)
        .then(response => saveFile(response));
    }

    export function getConflicts(project: Lite<ProjectEntity>): Promise<WorkPackageSyncModel> {
      return ajaxGet({ url: "/api/wp/getConflicts/" + project.id });
    }

    export function getCustomFields(project: Lite<ProjectEntity>): Promise<JiraField[]> {
      return ajaxGet({ url: "/api/wp/getCustomFields/"+ project.id });
    }
  }

  export interface JiraField{
    id: string;
    name: string;
    custom: boolean;
  }
}
