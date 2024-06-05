import * as React from 'react'
import { RouteObject } from 'react-router'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { Entity, Lite } from '@framework/Signum.Entities';
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { FindOptions } from '../../../Framework/Signum/React/Search';
import { FindOptionsAutocompleteConfig } from '../../../Framework/Signum/React/Lines';
import { ProjectEntity, ProjectOperation } from '../../Meros.Project/Meros.Project';
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, WorkPackageConfigurationEntity } from './Meros.Planning.WorkPackage';
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';

export namespace WorkPackageClient {
  
  export function start(options: { routes: RouteObject[] }) {

    options.routes.push({ path: "/workPackageDiagramm/:projectId?", element: <ImportComponent onImport={() => import("./Templates/WorkPackageDiagramm")} /> });

    Navigator.addSettings(new EntitySettings(ProjectWorkPackageEntity, m => import('./Templates/ProjectWorkPackage')));
    Navigator.addSettings(new EntitySettings(WorkPackageConfigurationEntity, m => import('./Templates/WorkPackageConfiguration')));

    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Delete, { isVisible: e => false }));
  }
  
  export namespace API {
  }
}
