import * as React from 'react'
import { RouteObject } from 'react-router'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { Entity, Lite, is, toLite } from '@framework/Signum.Entities';
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { PSCImportModel, PSCImportResultModel, ProjectAssumptionEntity, ProjectConstrainEntity, ProjectDeliverableEntity, ProjectGoalEntity, ProjectRequirementEntity, ProjectServiceEntity, ProjectServiceOperation, ServiceEstimationModel, ServiceTemplateEntity, ServiceTemplateOperation } from './Meros.Planning.PSC';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { FindOptions } from '../../../Framework/Signum/React/Search';
import { FindOptionsAutocompleteConfig, TypeContext } from '../../../Framework/Signum/React/Lines';
import { ProjectEntity, ProjectOperation } from '../../Meros.Project/Meros.Project';
import { AutoFocus } from '../../../Framework/Signum/React/Components/AutoFocus';
import HtmlViewer from '../../Meros.Project/Templates/HtmlViewer';
import * as AppContext from '@framework/AppContext'
import { HelpIcon } from '../../../Framework/Extensions/Signum.Help/HelpWidget';
import { TypeHelpEntity } from '../../../Framework/Extensions/Signum.Help/Signum.Help';
import { MemberInfo } from '@framework/Reflection';

export namespace PSCClient {
  
  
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
  
    Operations.addSettings(new EntityOperationSettings(ProjectServiceOperation.ImportServiceTemplate, {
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
  
  export interface PSCConnection {
    key: string;
    connectionId: string;
    user: Lite<UserEntity>;
    locked: Lite<Entity>[];
  }
}

export function CollaboratedUsers(p: { connections?: PSCClient.PSCConnection[] | null }) {
  return (<div className='d-flex'>{p.connections?.map((c, i) => <span className='me-1' key={i} style={{ opacity: c.locked.length > 0 ? 1 : 0.5 }}><SmallProfilePhoto user={c.user} /></span>)}</div>)
}

export function isReadOnly(entity: Entity, connections: PSCClient.PSCConnection[] | null) {
  return !entity.isNew && connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && !is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined;
}

export function isLockedByUser(entity: Entity, connections: PSCClient.PSCConnection[] | null) {
  return !entity.isNew && connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined;
}

export function FocusableItem(child: React.ReactElement, isActive: boolean) {
  return isActive ? <AutoFocus >{child}</AutoFocus> : child;
}

export function BorderedText(ctx: TypeContext<any | null>, onClick?: (s : string) => void, text?: string, extraStyle?: React.CSSProperties) {

  return <div className='form-group form-group-sm' onClick={e => onClick ? onClick(ctx.niceName()) : undefined}>
    <label className="label-sm">{ctx.niceName()}</label>
    <div className='form-control form-control-sm' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, whiteSpace: 'pre-wrap', ...extraStyle }}>
      {text ?? ctx.value}
    </div>
  </div>
}

export function BorderedHtml(ctx: TypeContext<any | null>, onClick: (s: string) => void, extraStyle?: React.CSSProperties) {

  return <div className='form-group form-group-sm' onClick={e => onClick(ctx.niceName())}>
    <label className="label-sm">{ctx.niceName()}</label>
    <div className='form-control form-control-sm' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, whiteSpace: 'pre-wrap', ...extraStyle }}>
      <HtmlViewer text={ctx.value} />
    </div>
  </div>
}

export function ControlWithHelp(node: Entity, ctx: TypeContext<any>, child: React.ReactNode, connections: PSCClient.PSCConnection[] | null, typeHelp: TypeHelpEntity | null | undefined) {
  return <div className='form-group form-group-sm'>
    <label className="label-sm">{ctx.niceName()}</label> {isLockedByUser(node, connections, ) && typeHelp && <HelpIcon ctx={ctx} typeHelp={typeHelp}></HelpIcon>}
    {child}
    {errorMsg(node, ctx.memberInfo())}
  </div>
}

export function errorMsg(node: Entity, mi: MemberInfo) {
  var ms = node.error;
  var field = mi.name.toLowerCase();
  var errMsg = ms && ms[field] && ms[field].length > 0 ? ms[field] : undefined;
  if (!errMsg)
    return null;
  return <span className='text-danger' style={{ fontSize: 14 }}>{errMsg}</span>
}

export function createRGB(level: number, rgb: number) {
  const baseValue = 16;
  let colorRGB = rgb + (level * baseValue);
  colorRGB = colorRGB > 255 ? 255 : colorRGB;
  return `rgb(${colorRGB},${colorRGB},${colorRGB})`;
}
