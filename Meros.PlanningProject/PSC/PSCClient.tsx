import * as React from 'react'
import { RouteObject } from 'react-router'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { Entity, JavascriptMessage, Lite, OperationMessage, SearchMessage, getMixin, getToString, is, toLite } from '@framework/Signum.Entities';
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { IProjectScope, PSCImportModel, PSCImportResultModel, PSCMessage, AssumptionEntity, AssumptionOperation, ChangeRequestCommentEntity, ChangeRequestEntity, ChangeRequestOperation,  ChangeRequestTemplateEntity,  ConstraintEntity,  ConstraintOperation, DeliverableEntity, DeliverableOperation, GoalEntity, GoalOperation, RequirementEntity, RequirementOperation, ServiceEntity, ServiceOperation, RiskAssumptionMixin, ServiceEstimationModel, ServiceTemplateEntity, ServiceTemplateOperation, DomainRolePlanningMixin } from './Meros.PlanningProject.PSC';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { EntityLink, FindOptions } from '../../../Framework/Signum/React/Search';
import { AutoLine, EntityDetail, FindOptionsAutocompleteConfig, TypeContext } from '../../../Framework/Signum/React/Lines';
import { IDomainEntity, ProjectEntity, ProjectOperation } from '../../Meros.Project/Meros.Project';
import { AutoFocus } from '../../../Framework/Signum/React/Components/AutoFocus';
import HtmlViewer from '../../Meros.Project/Templates/HtmlViewer';
import * as AppContext from '@framework/AppContext'
import { HelpIcon } from '../../../Framework/Extensions/Signum.Help/HelpWidget';
import { TypeHelpEntity } from '../../../Framework/Extensions/Signum.Help/Signum.Help';
import { MemberInfo, Type, toNumberFormat } from '@framework/Reflection';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { CollectionMessage } from '../../../Framework/Signum/React/Signum.External';
import { RiskEntity } from '../../Meros.Risk/Meros.Risk';
import { ImportComponent } from '@framework/ImportComponent'
import { BigValueClient } from '../../../Framework/Extensions/Signum.UserQueries/BigValueClient';
import GoalsCustomMessage, { ActiveGoalsCounter } from './Templates/GoalsCustomMessage';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { useAPI } from '../../../Framework/Signum/React/Hooks';
import { DomainRoleOptions } from '../../Meros.Project/ProjectClient';
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import { DateTime } from 'luxon'

export namespace PSCClient {

  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/goals/:key", element: <ImportComponent onImport={() => import("./Templates/GoalPage")} /> });
    options.routes.push({ path: "/requirements/:key", element: <ImportComponent onImport={() => import("./Templates/RequirementsPage")} /> });
    options.routes.push({ path: "/assumptions/:key", element: <ImportComponent onImport={() => import("./Templates/AssumptionsPage")} /> });
    options.routes.push({ path: "/constraints/:key", element: <ImportComponent onImport={() => import("./Templates/ConstrainstPage")} /> });
    options.routes.push({ path: "/deliverables/:key", element: <ImportComponent onImport={() => import("./Templates/DeliverablesPage")} /> });
    options.routes.push({ path: "/services/:key", element: <ImportComponent onImport={() => import("./Templates/ServicesPage")} /> });
    options.routes.push({ path: "/changerequest/:key", element: <ImportComponent onImport={() => import("./Templates/ChangeRequestPage")} /> });

    DomainRoleOptions.registerMixin(DomainRolePlanningMixin, b => b.planning, GoalEntity.propertyRouteAssert(a => a.domain));

    Navigator.addSettings(new EntitySettings(GoalEntity, m => import('./Templates/Goal'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(RequirementEntity, m => import('./Templates/Requirement')));
    Navigator.addSettings(new EntitySettings(ConstraintEntity, m => import('./Templates/Constraint')));
    Navigator.addSettings(new EntitySettings(AssumptionEntity, m => import('./Templates/Assumption')));
    Navigator.addSettings(new EntitySettings(ServiceEntity, m => import('./Templates/Service')));
    Navigator.addSettings(new EntitySettings(DeliverableEntity, m => import('./Templates/Deliverable')));
    Navigator.addSettings(new EntitySettings(ChangeRequestEntity, m => import('./Templates/ChangeRequest')));
    Navigator.addSettings(new EntitySettings(ServiceTemplateEntity, m => import('./Templates/ServiceTemplate')));
    Navigator.addSettings(new EntitySettings(ServiceEstimationModel, m => import('./Templates/ServiceEstimation'), { modalSize: 'sm' }));
    Navigator.addSettings(new EntitySettings(PSCImportModel, m => import('./Templates/PSCImportModel'), { modalSize: 'md' }));
    Navigator.addSettings(new EntitySettings(ChangeRequestTemplateEntity, m => import('./Templates/ChangeRequestTemplate'), { modalSize: 'md' }));
    Navigator.addSettings(new EntitySettings(ChangeRequestCommentEntity, m => import('./Templates/ChangeRequestComment')));

    Operations.addSettings(new EntityOperationSettings(GoalOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(GoalOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(GoalOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(GoalOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(RequirementOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(RequirementOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(RequirementOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(RequirementOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ConstraintOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ConstraintOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(AssumptionOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(AssumptionOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ServiceOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceOperation.Delete, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceOperation.ImportServiceTemplate, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(DeliverableOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(DeliverableOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(DeliverableOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(DeliverableOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ServiceTemplateOperation.Delete, { isVisible: e => false }));

    Operations.addSettings(new EntityOperationSettings(ChangeRequestOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ChangeRequestOperation.Move, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ChangeRequestOperation.Save, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ChangeRequestOperation.Delete, { isVisible: e => false }));

    Constructor.registerConstructor(RequirementEntity, props => RequirementEntity.New({ inOut: 'IN', creationDate: DateTime.now().toISO(), ...props }));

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


    Finder.formatRules.push({
      name: "CompletedGoals",
      isApplicable: qt => qt.type.name == "CompletedGoals",

      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          const ct = cell as { completed: number, total: number };
          var formatter = toNumberFormat("P");
          const percentage = ct.total > 0 ? Math.round(ct.completed / ct.total * 100) : 0;
          return cell ? <div className="progress" style={{ height: 18 }} title={formatter.format(percentage)}>
            <div className="progress-bar" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} style={{
              width: `${percentage}%`,
              fontSize: 12,
              backgroundColor: ct.completed < 0 ? 'red' : percentage > 100 ? 'purple' : '#2266ff'
            }} >{percentage > 0.3 ? `${ct.completed}/${ct.total}` : null}</div>{percentage <= 30 ? <div style={{ marginLeft: 5 }}>{`${ct.completed}/${ct.total}`}</div> : null}
          </div> : undefined
        }, false, "centered-cell");
      }
    });


    Finder.formatRules.push({
      name: "OKRProgress",
      isApplicable: qt => qt.propertyRoute == "(Goal).Progress" && qt.type.name == "number",
      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          const percentage = Math.round(cell * 100);
          return cell ? <div className="progress" style={{ height: 13 }} title={percentage.toString()}>
            <div className="progress-bar" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={1} style={{
              width: `${percentage}%`,
              backgroundColor: cell < 0 ? 'red' : cell > 1 ? 'var(--bs-info)' : 'var(--bs-success)'
            }} >{percentage}%</div>
          </div> : undefined
        }, false, "centered-cell");
      }
    });

  }

  export namespace API {
    export function importPSCFromExcel(model: PSCImportModel, type: Type<IProjectScope>): Promise<PSCImportResultModel> {
      return ajaxPost({ url: `/api/psc/importPSCFromExcel/${type.typeName}` }, model);
    }

    export function exportPSCToExcel(domain: Lite<IDomainEntity>, type: Type<IProjectScope>): void {
      ajaxPostRaw({ url: `/api/psc/exportPSCToExcel/${type.typeName}` }, domain)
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
