import * as React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as Operations from '@framework/Operations'
import * as Constructor from '@framework/Constructor'
import { Lite, getToString } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { classes } from '@framework/Globals';
import { CheckboxLine, FindOptionsAutocompleteConfig } from '@framework/Lines';
import { ajaxGet, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import { ImportComponent } from '@framework/ImportComponent'
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig'
import { getAccessToken, getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { EntityOperationSettings } from '@framework/Operations'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getQueryKey } from '@framework/Reflection'
import { registerChangeLogModule } from '@framework/Basics/ChangeLogClient'
import { currentUser } from '@extensions/Signum.Authorization/AuthClient'
import { NewItemPosition, WBSItemEntity } from './Meros.Planning.WBS'
import { ProjectEntity } from '../../Meros.Project/Meros.Project'


export function start(options: { routes: RouteObject[] }) {
  options.routes.push({ path: "/WBS/:projectId?", element: <ImportComponent onImport={() => import("./Templates/WBSTableEditorPage")} /> });
  options.routes.push({ path: "/WBSVisualEditor/:projectId?", element: <ImportComponent onImport={() => import("./Templates/WBSVisualEditorPage")} /> });

  Finder.addSettings({
    queryName: WBSItemEntity,
    defaultOrders: [{ token: WBSItemEntity.token(a => a.code), orderType: 'Ascending' }]
  });
}

export namespace API {
  export function getWBS(project: Lite<ProjectEntity>): Promise<WBSItemInfo[]> {
    return ajaxGet({ url: `/api/wbs/getWBS/${project.id}` });
  }

  export function addWBSItem(request: WBSItemRequest): Promise<boolean> {
    return ajaxPost({ url: `/api/wbs/addWBSItem` }, request);
  }
}

export interface WBSItemInfo {
  entity: WBSItemEntity;
  level: number;
}

export interface WBSItemRequest {
  node: Lite<WBSItemEntity> | null;
  project: Lite<ProjectEntity>;
  position: NewItemPosition;
}
