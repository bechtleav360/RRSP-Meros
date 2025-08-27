import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { EventEntity, PlanBaselineEntity, PlanLevel, PlanLevelColorConfigEntity, ProjectPlanEntity, ProjectWorkPackageEntity, ProjectWorkPackageOperation, ProjectWorkPackageTemplateEntity, WorkPackageImportModel, WorkPackageImportResultModel, WorkPackageMessage, WorkPackageSyncModel, WPSyncConfigurationEntity } from './Meros.Planning.WorkPackage';
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { JavascriptMessage, Lite, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ajaxGet, ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { TypeContext } from '../../../Framework/Signum/React/Lines';
import WorkPackageSync from './Templates/WorkPackageSyncModel';
import * as AppContext from "@framework/AppContext"
import { PSCImportModel, PSCImportResultModel } from '../PSC/Meros.Planning.PSC';
import { PortfolioEntity } from '../../Meros.Portfolio/Meros.Portfolio';
import { EscalationLevel } from '../../Meros.Risk/Meros.Risk';
import { EncryptedProjectStringFormatter, LockedIcon, decryptData, useCryptoKey } from '../../Meros.Project/Cryptography'
import { useAPI } from '../../../Framework/Signum/React/Hooks';
import { DateTime } from 'luxon'

export namespace WorkPackageClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/projectPlanner/:projectPlanId?", element: <ImportComponent onImport={() => import("./Templates/ProjectPlannerPage")} /> });
    options.routes.push({ path: "/planOverview/:liteKey", element: <ImportComponent onImport={() => import("./Templates/PlanOverviewPage")} /> });

    Navigator.addSettings(new EntitySettings(ProjectWorkPackageEntity, m => import('./Templates/ProjectWorkPackage')));
    Navigator.addSettings(new EntitySettings(ProjectWorkPackageTemplateEntity, m => import('./Templates/ProjectWorkPackageTemplate')));
    Navigator.addSettings(new EntitySettings(WPSyncConfigurationEntity, m => import('./Templates/WPSyncConfiguration')));
    Navigator.addSettings(new EntitySettings(ProjectPlanEntity, m => import('./Templates/ProjectPlan')));
    Navigator.addSettings(new EntitySettings(PlanBaselineEntity, m => import('./Templates/PlanBaseline'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(WorkPackageImportModel, m => import('./Templates/WorkPackageImportModel'), { modalSize: 'md' }));
    Navigator.addSettings(new EntitySettings(PlanLevelColorConfigEntity, m => import('./Templates/PlanLevelColorConfig'), { modalSize: 'md' }));

    Navigator.addSettings(new EntitySettings(EventEntity, m => import('./Templates/Event')));

    Finder.addSettings({
      queryName: EventEntity,
      hiddenColumns: [
        { token: EventEntity.token(a => a.project) },
        { token: EventEntity.token(a => a.project.entity?.enableEncryption) }
      ],
    });

    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Generate, {
      icon: 'gear',
      color: 'warning'
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.UpdateManualByEffort, { isVisible: e => false}));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.SyncWorkPackages,
      {
        isVisible: e => false,
        onClick: async eoc => {
          var model = await API.getConflicts(eoc.getLite());

          if (model.conflicts.length == 0) {
            Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key, model).then(r => Operations.notifySuccess());
            return;
          }

          var result = await MessageModal.show({
            size: 'lg',
            buttons: 'ok_cancel',
            title: WorkPackageMessage.SelectSyncSource.niceToString(),
            message: <WorkPackageSync ctx={TypeContext.root(model)} />
          });
          if (result == 'ok')
            Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key, model).then(r => Operations.notifySuccess());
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

    export function importFromExcel(model: WorkPackageImportModel): Promise<WorkPackageImportResultModel> {
      return ajaxPost({ url: `/api/wp/importFromExcel` }, model);
    }

    export function getPlanOverviewInfo(litekey: string): Promise<PlanOverviewInfo[]> {
      return ajaxGet({ url: `/api/wp/getPlanOverviewInfo/${litekey}` });
    }
  }

  export interface JiraField{
    id: string;
    name: string;
    custom: boolean;
  }
}

export interface PlanOverviewInfo {
  lite: Lite<ProjectEntity> | Lite<PortfolioEntity> | Lite<ProjectWorkPackageEntity>;
  parent: Lite<ProjectEntity> | Lite<PortfolioEntity> | Lite<ProjectWorkPackageEntity> | null;
  startDate: string;
  endDate: string;
  progress: number;
  level: PlanLevel;
  projectPlan: Lite<ProjectPlanEntity> | null;
  depth: number;
}
