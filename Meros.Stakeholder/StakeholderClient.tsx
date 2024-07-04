import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { ImportComponent } from '@framework/ImportComponent'
import {ProjectStakeholderTemplateEntity, StakeholderEntity, StakeholderLogEntity} from './Meros.Stakeholder'
import { Lite } from '@framework/Signum.Entities'
import { ProjectEntity, StakeholderEmailRecipientsModel } from '../Meros.Project/Meros.Project'
import { ajaxGet } from '@framework/Services'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'

export namespace StakeholderClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.Stakeholder", () => import("./Changelog"));
  
    options.routes.push({ path: "/StakeholderManagement/:projectId?", element: <ImportComponent onImport={() => import("./Templates/StakeholderManagementPage")} /> });
  
    Navigator.addSettings(new EntitySettings(StakeholderEntity, a => import('./Templates/Stakeholder')));
    Navigator.addSettings(new EntitySettings(StakeholderLogEntity, a => import('./Templates/StakeholderLog')));
    Navigator.addSettings(new EntitySettings(StakeholderEmailRecipientsModel, t => import('./Templates/StakeholderEmailRecipientsModel'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(ProjectStakeholderTemplateEntity, a => import('./Templates/ProjectStakeholderTemplate')));
  }
  
  export namespace API {
    export function getStakeholderEmailRecipients(lite: Lite<ProjectEntity>): Promise<StakeholderEmailRecipientsModel> {
      return ajaxGet({ url: `/api/promt/getStakeholderEmailRecipients/${lite.id}` });
    }
  
    export function getContactListTemplate(projectId: string): Promise<Lite<WordTemplateEntity> | null> {
      return ajaxGet({ url: `/api/promt/getContactListTemplate/${projectId}` });
    }
  }
}
