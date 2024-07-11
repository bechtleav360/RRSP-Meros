import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, ProjectWorkPackageTemplateEntity, WorkPackageConfigurationEntity } from './Meros.Planning.WorkPackage';
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { Lite } from '@framework/Signum.Entities';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';

export namespace WorkPackageClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/workPackageDiagramm/:projectId?", element: <ImportComponent onImport={() => import("./Templates/WorkPackageDiagramm")} /> });

    Navigator.addSettings(new EntitySettings(ProjectWorkPackageEntity, m => import('./Templates/ProjectWorkPackage')));
    Navigator.addSettings(new EntitySettings(WorkPackageConfigurationEntity, m => import('./Templates/WorkPackageConfiguration')));
    Navigator.addSettings(new EntitySettings(ProjectWorkPackageTemplateEntity, m => import('./Templates/ProjectWorkPackageTemplate')));

    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Delete, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.SavePlanning, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.SyncWorkPackages, { isVisible: e => false }));
  }
  
  export namespace API {
    export function exportWorkPackagesToExcel(project: Lite<ProjectEntity>): void {
      ajaxPostRaw({ url: `/api/wp/exportWorkPackagesToExcel` }, project)
        .then(response => saveFile(response));
    }
  }
}
