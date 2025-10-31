import * as React from 'react'
import { RouteObject } from 'react-router'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { Entity, JavascriptMessage, Lite, OperationMessage, SearchMessage, getMixin, getToString, is, toLite } from '@framework/Signum.Entities';
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { IProjectScope, PSCImportModel, PSCImportResultModel, PSCMessage, ProjectAssumptionEntity, ProjectAssumptionOperation, ProjectChangeRequestCommentEntity, ProjectChangeRequestEntity, ProjectChangeRequestOperation,  ProjectChangeRequestTemplateEntity,  ProjectConstraintEntity,  ProjectConstraintOperation, ProjectDeliverableEntity, ProjectDeliverableOperation, GoalEntity, GoalOperation, ProjectRequirementEntity, ProjectRequirementOperation, ProjectServiceEntity, ProjectServiceOperation, RiskAssumptionMixin, ServiceEstimationModel, ServiceTemplateEntity, ServiceTemplateOperation } from './Meros.Planning.PSC';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { EntityLink, FindOptions } from '../../../Framework/Signum/React/Search';
import { AutoLine, EntityDetail, FindOptionsAutocompleteConfig, TypeContext } from '../../../Framework/Signum/React/Lines';
import { ProjectEntity, ProjectOperation } from '../../Meros.Project/Meros.Project';
import { AutoFocus } from '../../../Framework/Signum/React/Components/AutoFocus';
import HtmlViewer from '../../Meros.Project/Templates/HtmlViewer';
import * as AppContext from '@framework/AppContext'
import { HelpIcon } from '../../../Framework/Extensions/Signum.Help/HelpWidget';
import { TypeHelpEntity } from '../../../Framework/Extensions/Signum.Help/Signum.Help';
import { MemberInfo } from '@framework/Reflection';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { CollectionMessage } from '../../../Framework/Signum/React/Signum.External';
import { RiskEntity } from '../../Meros.Risk/Meros.Risk';
import { ImportComponent } from '@framework/ImportComponent'
import { BigValueClient } from '../../../Framework/Extensions/Signum.UserQueries/BigValueClient';
import GoalsCustomMessage, { ActiveGoalsCounter } from './Templates/GoalsCustomMessage';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { useAPI } from '../../../Framework/Signum/React/Hooks';

export namespace PSCClient {


  export function start(options: { routes: RouteObject[] }): void {
    options.routes.push({ path: "/PSCPage/:projectId", element: <ImportComponent onImport={() => import("./Templates/ProjectPSCPage")} /> });
    options.routes.push({ path: "/goalPage/:key", element: <ImportComponent onImport={() => import("./Templates/DomainGoalPage")} /> });

    Navigator.addSettings(new EntitySettings(GoalEntity, m => import('./Templates/Goal')));
    Navigator.addSettings(new EntitySettings(ProjectRequirementEntity, m => import('./Templates/ProjectRequirement')));
    Navigator.addSettings(new EntitySettings(ProjectConstraintEntity, m => import('./Templates/ProjectConstraint')));
    Navigator.addSettings(new EntitySettings(ProjectAssumptionEntity, m => import('./Templates/ProjectAssumption')));
    Navigator.addSettings(new EntitySettings(ProjectServiceEntity, m => import('./Templates/ProjectService')));
    Navigator.addSettings(new EntitySettings(ProjectDeliverableEntity, m => import('./Templates/ProjectDeliverable')));
    Navigator.addSettings(new EntitySettings(ProjectChangeRequestEntity, m => import('./Templates/ProjectChangeRequest')));
    Navigator.addSettings(new EntitySettings(ServiceTemplateEntity, m => import('./Templates/ServiceTemplate')));
    Navigator.addSettings(new EntitySettings(ServiceEstimationModel, m => import('./Templates/ServiceEstimation'), { modalSize: 'sm' }));
    Navigator.addSettings(new EntitySettings(PSCImportModel, m => import('./Templates/PSCImportModel'), { modalSize: 'md' }));
    Navigator.addSettings(new EntitySettings(ProjectChangeRequestTemplateEntity, m => import('./Templates/ProjectChangeRequestTemplate'), { modalSize: 'md' }));
    Navigator.addSettings(new EntitySettings(ProjectChangeRequestCommentEntity, m => import('./Templates/ProjectChangeRequestComment')));

    Operations.addSettings(new EntityOperationSettings(GoalOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(GoalOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(GoalOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(GoalOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ProjectRequirementOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectRequirementOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectRequirementOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectRequirementOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ProjectConstraintOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectConstraintOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ProjectAssumptionOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectAssumptionOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ProjectServiceOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectServiceOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectServiceOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectServiceOperation.Delete, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectServiceOperation.ImportServiceTemplate, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ProjectDeliverableOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectDeliverableOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectDeliverableOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectDeliverableOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ProjectChangeRequestOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectChangeRequestOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectChangeRequestOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectChangeRequestOperation.Delete, { isVisible: e => false }));

    Navigator.getSettings(RiskEntity)!.overrideView((rep) => {
      var ar = getMixin(rep.ctx.value, RiskAssumptionMixin);
      
      if (ar) {
        rep.insertAfterLine(r => r.origin, ctx => [
          ar.assumption && <EntityDetail ctx={ctx.subCtx(RiskAssumptionMixin).subCtx(r => r.assumption, { formSize: "sm" })} readOnly getComponent={mctx => {
            return (
              <div >
                <EntityLink lite={ar.assumption!} />
                <br />
                <AutoLine ctx={mctx.subCtx(a => a.title, { formGroupStyle: 'Basic' })} />
                <AutoLine ctx={mctx.subCtx(a => a.validatedBy, { formGroupStyle: 'Basic' })} />
                {renderBorderedHtml(mctx.subCtx(a => a.description), () => null, { minHeight: 52 })}
                {renderBorderedHtml(mctx.subCtx(a => a.otherInformation), () => null, { minHeight: 52 })}
              </div>
            );
          }} />

        ]);
      }
    });


    BigValueClient.registerCustomBigValue(ProjectEntity, "TotalActiveGoals", {
      customValue: p => <ActiveGoalsCounter project={p.entity!} />,
      customMessage: p => <GoalsCustomMessage project={p.entity!} />
    });
  }

  export namespace API {
    export function importPSCFromExcel(model: PSCImportModel): Promise<PSCImportResultModel> {
      return ajaxPost({ url: `/api/psc/importPSCFromExcel` }, model);
    }

    export function exportPSCToExcel(project: Lite<ProjectEntity>): void {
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

export function CollaboratedUsers(p: { connections?: PSCClient.PSCConnection[] | null }): React.JSX.Element {
  return (<div className='d-flex'>{p.connections?.map((c, i) => <span className='me-1' key={i} style={{ opacity: c.locked.length > 0 ? 1 : 0.5 }}><SmallProfilePhoto user={c.user} /></span>)}</div>)
}

export function isReadOnly(entity: Entity, connections: PSCClient.PSCConnection[] | null): true | undefined {
  return !entity.isNew && connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && !is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined;
}

export function isLockedByUser(entity: Entity, connections: PSCClient.PSCConnection[] | null): true | undefined {
  return !entity.isNew && connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined;
}

export function renderFocusableItem(child: React.ReactElement, isActive: boolean): React.JSX.Element {
  return isActive ? <AutoFocus >{child}</AutoFocus> : child;
}

export function renderBorderedText(ctx: TypeContext<any | null>, onClick?: (s: string) => void, text?: string, extraStyle?: React.CSSProperties): React.JSX.Element {
  const clickable = Boolean(onClick);

  return (
    <div className="form-group form-group-sm">
      <label className="label-sm" htmlFor={ctx.niceName()}>{ctx.niceName()}</label>
      {clickable ? (
        <button
          type="button"
          id={ctx.niceName()}
          className="form-control form-control-sm text-start"
          onClick={() => onClick?.(ctx.niceName())}
          style={{
            backgroundColor: ctx.readOnly ? "var(--bs-secondary-bg)" : undefined,
            paddingTop: 4,
            paddingBottom: 4,
            whiteSpace: "pre-wrap",
            ...extraStyle,
          }}>
          {text ?? ctx.value}
        </button>
      ) : (
        <div
          id={ctx.niceName()}
          className="form-control form-control-sm"
          style={{
            backgroundColor: ctx.readOnly ? "var(--bs-secondary-bg)" : undefined,
            paddingTop: 4,
            paddingBottom: 4,
            whiteSpace: "pre-wrap",
            ...extraStyle,
          }}>
          {text ?? ctx.value}
        </div>
      )}
    </div>
  );
}

export function renderBorderedHtml(ctx: TypeContext<any | null>, onClick: (s: string) => void, extraStyle?: React.CSSProperties): React.JSX.Element {
  const clickable = Boolean(onClick);

  return (
    <div className="form-group form-group-sm">
      <label className="label-sm" htmlFor={ctx.niceName()}>
        {ctx.niceName()}
      </label>

      {clickable ? (
        <button
          type="button"
          id={ctx.niceName()}
          className="form-control form-control-sm text-start p-0"
          onClick={() => onClick(ctx.niceName())}
          style={{
            backgroundColor: ctx.readOnly ? "var(--bs-secondary-bg)" : undefined,
            paddingLeft: 10,
            paddingRight: 10,
            whiteSpace: "pre-wrap",
            ...extraStyle,
          }}>
          <HtmlViewer text={ctx.value} />
        </button>
      ) : (
        <div
          id={ctx.niceName()}
          className="form-control form-control-sm"
          style={{
            backgroundColor: ctx.readOnly ? "var(--bs-secondary-bg)" : undefined,
            paddingLeft: 10,
            paddingRight: 10,
            paddingTop: 0,
            paddingBottom: 0,
            whiteSpace: "pre-wrap",
            ...extraStyle,
          }}>
          <HtmlViewer text={ctx.value} />
        </div>
      )}
    </div>
  );
}


export function renderControlWithHelp(node: Entity, ctx: TypeContext<any>, child: React.ReactNode, connections: PSCClient.PSCConnection[] | null, typeHelp: TypeHelpEntity | null | undefined, groupExtraStyle?: React.CSSProperties): React.JSX.Element {
  return <div className='form-group form-group-sm' style={{ ...groupExtraStyle }}>
    <label className="label-sm" >{ctx.niceName()}{isLockedByUser(node, connections) && typeHelp && <HelpIcon ctx={ctx} typeHelp={typeHelp}></HelpIcon>}</label>
    {child}
    {errorMsg(node, ctx.memberInfo())}
  </div>
}

export function errorMsg(node: Entity, mi: MemberInfo): React.JSX.Element | null {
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

export async function handleDelete(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>, node: IProjectScope, operationKey: string, onRefresh: () => void, connections: PSCClient.PSCConnection[] | null, nodes: IProjectScope[]): Promise<void> {
  e.preventDefault();
  var locked = connections!.flatMap(c => c.locked);
  var lockedChilds = nodes.filter(n => !n.isNew && !is(n, toLite(node)) && locked.some(l => is(l, toLite(n))) && n.routeId!.startsWith(node.routeId!));
  if (lockedChilds.length > 0) {
    await MessageModal.show({
      title: JavascriptMessage.error.niceToString(),
      message: PSCMessage.YouCanNotDeleteThisNodeBecauseSomeChildOfThisNodeAreLockedByOtherUsersLockedNodeRouteIdAre0.niceToString().formatHtml(<div>{lockedChilds.map(c => <strong style={{ color: 'red' }} > {getToString(c)}</strong >).joinCommaHtml(CollectionMessage.And.niceToString())}</div>),
      buttons: "ok",
      icon: "error",
      style: "error",
    });
    return;
  }

  var result = await MessageModal.show({
    title: OperationMessage.Confirm.niceToString(),
    message: PSCMessage.PleaseConfirmYouWantToDeleteNode0WithAllSubNodes.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(node)}</strong>),
    buttons: "yes_no",
    icon: "warning",
    style: "warning",
  });

  if (result == 'yes') {
    Operations.API.deleteLite(toLite(node), operationKey).then(() => {
      Operations.notifySuccess();
      onRefresh();
    });
  }
}
