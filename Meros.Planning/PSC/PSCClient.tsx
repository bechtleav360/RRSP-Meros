import * as React from 'react'
import { RouteObject } from 'react-router'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { Entity, Lite } from '@framework/Signum.Entities';
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { PSCImportModel, PSCImportResultModel, ProjectAssumptionEntity, ProjectConstrainEntity, ProjectDeliverableEntity, ProjectGoalEntity, ProjectRequirementEntity, ProjectServiceEntity, ProjectServiceOperation, ServiceEstimationModel, ServiceTemplateEntity, ServiceTemplateOperation } from './Meros.Planning.PSC';
import * as Navigator from '@framework/Navigator'
import * as Operations from '@framework/Operations'
import { EntitySettings } from '@framework/Navigator';
import { FindOptions } from '../../../Framework/Signum/React/Search';
import { FindOptionsAutocompleteConfig } from '../../../Framework/Signum/React/Lines';
import { ProjectEntity, ProjectOperation } from '../../Meros.Project/Meros.Project';


export function start(options: { routes: RouteObject[] }) {

  Navigator.addSettings(new EntitySettings(ProjectGoalEntity, m => import('./Templates/ProjectGoal')));
  Navigator.addSettings(new EntitySettings(ProjectRequirementEntity, m => import('./Templates/ProjectRequirement')));
  Navigator.addSettings(new EntitySettings(ProjectConstrainEntity, m => import('./Templates/ProjectConstrain')));
  Navigator.addSettings(new EntitySettings(ProjectAssumptionEntity, m => import('./Templates/ProjectAssumption')));
  Navigator.addSettings(new EntitySettings(ProjectServiceEntity, m => import('./Templates/ProjectService')));
  Navigator.addSettings(new EntitySettings(ProjectDeliverableEntity, m => import('./Templates/ProjectDeliverable')));
  Navigator.addSettings(new EntitySettings(ServiceTemplateEntity, m => import('./Templates/ServiceTemplates')));
  Navigator.addSettings(new EntitySettings(ServiceEstimationModel, m => import('./Templates/ProjectServices'), { modalSize: 'sm' }));
  Navigator.addSettings(new EntitySettings(PSCImportModel, m => import('./Templates/PSCImportModel'), { modalSize: 'md' }));

  Operations.addSettings(new Operations.EntityOperationSettings(ProjectServiceOperation.ImportServiceTemplate, {
    isVisible: e => false,
  }));
}

export namespace API {
  export function importPSCFromExcel(model: PSCImportModel): Promise<PSCImportResultModel> {
    return ajaxPost({ url: `/api/psc/importPSCFromExcel` }, model);
  }

  export function downloadExcelTemplate() {
    ajaxGetRaw({ url: `/api/psc/downloadExcelTemplate` })
      .then(response => saveFile(response));
  }

  export function exportPSCToExcel(project: Lite<ProjectEntity>) {
    ajaxPostRaw({ url: `/api/psc/exportPSCToExcel` }, project)
      .then(response => saveFile(response));
  }

}

export function CollaboratedUsers(p: { connections?: PSCConnection[] | null }) {
  return (<div className='d-flex'>{p.connections?.map((c, i) => <span className='me-1' key={i} style={{ opacity: c.focusedId ? 1 : 0.5 }}><SmallProfilePhoto user={c.user} /></span>)}</div>)
}

export interface PSCConnection {
  key: string;
  connectionId: string;
  user: Lite<UserEntity>;
  focusedId?: string;
}
