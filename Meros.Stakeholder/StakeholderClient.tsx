import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { ImportComponent } from '@framework/ImportComponent'
import { StakeholderTemplateEntity, StakeholderEntity, StakeholderLogEntity, DomainRoleStakeholderMixin } from './Meros.Stakeholder'
import { DomainRoleOptions } from '../Meros.Project/ProjectClient'
import { Lite } from '@framework/Signum.Entities'
import { ProjectEntity, StakeholderEmailRecipientsModel } from '../Meros.Project/Meros.Project'
import { ajaxGet } from '@framework/Services'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { Constructor } from '../../Framework/Signum/React/Constructor'

export namespace StakeholderClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.Stakeholder", () => import("./Changelog"));
  
    options.routes.push({ path: "/StakeholderManagement/:domainKey?", element: <ImportComponent onImport={() => import("./Templates/StakeholderManagementPage")} /> });
  
    Navigator.addSettings(new EntitySettings(StakeholderEntity, a => import('./Templates/Stakeholder')));
    Navigator.addSettings(new EntitySettings(StakeholderLogEntity, a => import('./Templates/StakeholderLog')));
    Navigator.addSettings(new EntitySettings(StakeholderTemplateEntity, a => import('./Templates/StakeholderTemplate')));
    DomainRoleOptions.registerMixin(DomainRoleStakeholderMixin, b => b.stakeholder, StakeholderEntity.tryPropertyRoute(a => a.domain));

    Constructor.registerConstructor(StakeholderEntity, (props) => StakeholderEntity.New({ contactGroup: 'Internal', ...props }));
  }
  
  export namespace API { 
    export function getContactListTemplate(projectId: string): Promise<Lite<WordTemplateEntity> | null> {
      return ajaxGet({ url: `/api/promt/getContactListTemplate/${projectId}` });
    }
  }
}
