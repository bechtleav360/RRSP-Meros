import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectServiceEntity, ProjectServiceMessage, ProjectServiceOperation, ServiceEstimationModel } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine'
import { DateTime } from 'luxon'
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils } from '../../../../Framework/Signum/React/Globals'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'

export function ProjectServices(p: { project: Lite<ProjectEntity> }) {

  const forceUpdate = useForceUpdate();

  const [expandedLevel, setExpandedLevel] = React.useState(1);
  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectServiceEntity.typeName}${projectId}`;
  var hasWriteAccess = React.useMemo(() => ProjectServiceEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  var project = Navigator.useFetchInState(p.project);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectServiceEntity[]) => Finder.fetchEntities({
    queryName: ProjectServiceEntity,
    filterOptions: [
      { token: ProjectServiceEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.title = oldItem.title;
        newItem.parent = oldItem.parent;
        newItem.description = oldItem.description;
        newItem.owner = oldItem.owner;
        newItem.estimation = oldItem.estimation;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && prevNewNode.saving != 'saved' ? prevNewNode : ProjectServiceEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newNode);
    return list;
  }), [p.project], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectServiceEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: Entity) {
    if (!hasWriteAccess)
      return;

    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProjectServiceEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectServiceOperation.Save).then(g => {
        node.saving = "saved"
        forceUpdate();
        if (lite.id)
          conn?.send("RemoveLock", hubKey, lite);
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    } else {
      conn?.send("RemoveLock", hubKey, lite);
    }
  }

  function handleImport(e: React.MouseEvent) {
    e.preventDefault();
    Operations.API.executeLite(p.project, ProjectServiceOperation.ImportServiceTemplate).then(r => {
      Operations.notifySuccess();
      reloadNodes();
    });
  }
  return (
    <div>
      <div className="row mb-1">
        <div className="col-sm-4 d-flex">
          <button className="btn btn-sm btn-outline-secondary me-3" onClick={e => {
            e.preventDefault();
            setExpandedLevel(a => a + 1);
          }}>{PSCMessage.ExpandLevel0.niceToString(expandedLevel)}</button>
          <button className="btn btn-sm btn-outline-secondary me-3" disabled={expandedLevel == 1} onClick={e => {
            e.preventDefault();
            setExpandedLevel(a => a - 1);
          }}>{PSCMessage.CollapseLevel0.niceToString(expandedLevel)}</button>
        </div>
        <div className="col-sm-4 d-flex">
          <CollaboratedUsers connections={connections} />
        </div>
        <div className="col-sm-4 d-flex justify-content-end">
          {hasWriteAccess && <button className='btn btn-sm btn-outline-secondary ' onClick={handleImport}>{PSCMessage.ImportFromServiceTemplate.niceToString()}</button>}
        </div>
      </div>
      <div className='w-100 border' style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', display: 'inline-block' }}>
        <table className="table" >
          <tbody>
            {nodes?.filter(n => n.parent == null || n.isNew).map(g => <NodeWithChildren key={g.id ?? g.temporalId}
              hasWriteAccess={hasWriteAccess}
              node={g}
              level={1}
              expandedLevel={expandedLevel}
              onRefresh={reloadNodes}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={e => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              project={project}
              nodes={nodes}
              typeHelp={typeHelp}
            />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodeWithChildren(p: {
  hasWriteAccess: boolean,
  node: ProjectServiceEntity,
  level: number,
  expandedLevel: number,
  onRefresh: () => void,
  onSaveAndRemoveLock: (n: ProjectServiceEntity) => void,
  onFocus: (n: ProjectServiceEntity) => void,
  connections: PSCClient.PSCConnection[],
  nodes: ProjectServiceEntity[],
  typeHelp: TypeHelpEntity | null | undefined,
  project?: ProjectEntity | null
}) {
  var node = p.node;
  const user = toLite(AppContext.currentUser! as UserEntity);
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const [focusing, setFocusing] = React.useState(false);

  const [clickedItem, setClickedItem] = React.useState<string | null>(null);
  const children = p.nodes.filter(n => is(n.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node) || focusing || node.isNew);

  function isReadOnly(entity: Entity) {
    return !entity.isNew && p.connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && !is(c.user, user)) ? true : undefined;
  }

  function isLockedByUser(entity: Entity) {
    return !entity.isNew && p.connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && is(c.user, user)) ? true : undefined;
  }

  function FocusableItem(child: React.ReactElement, ctx: TypeContext<any | null>) {
    if (clickedItem == ctx.niceName())
      return <AutoFocus >{child}</AutoFocus>
    return child;
  }

  function BorderedText(ctx: TypeContext<any | null>, text?: string, extraStyle?: React.CSSProperties) {

    return <div className='form-group form-group-sm' onClick={e => setClickedItem(ctx.niceName())}>
      <label className="label-sm">{ctx.niceName()}</label>
      <div className='form-control form-control-sm' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, whiteSpace: 'pre-wrap', ...extraStyle }}>
        {text ?? ctx.value}
      </div>
    </div>
  }

  function ControlWithHelp(ctx: TypeContext<any>, child: React.ReactNode) {
    return <div className='form-group form-group-sm'>
      <label className="label-sm">{ctx.niceName()}</label> {isLockedByUser(node) && p.typeHelp && <HelpIcon ctx={ctx} typeHelp={p.typeHelp}></HelpIcon>}
      {child}
      {errorMsg(node, ctx.memberInfo())}
    </div>
  }

  function errorMsg(node: Entity, mi: MemberInfo) {
    var ms = node.error;
    var field = mi.name.toLowerCase();
    var errMsg = ms && ms[field] && ms[field].length > 0 ? ms[field] : undefined;
    if (!errMsg)
      return null;
    return <span className='text-danger' style={{ fontSize: 14 }}>{errMsg}</span>
  }
  function createRGB(level: number, rgb: number) {
    const baseValue = 16;
    let colorRGB = rgb + (level * baseValue);
    colorRGB = colorRGB > 255 ? 255 : colorRGB;
    return `rgb(${colorRGB},${colorRGB},${colorRGB})`;
  }

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node)) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

  return (
    <>
      <tr key={node.id} className='form-control-sm'
        onBlur={e => {
          if (e.relatedTarget == null || DomUtils.closest(e.target, "tr") != DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
            setFocusing(false);
            p.onSaveAndRemoveLock(ctx.value);
          }
        }}

        onClick={e => {
          if (!ctx.readOnly)
            setFocusing(true);
        }}

        onFocus={e => {
          var tr = DomUtils.closest(e.target, "tr")!;

          if (e.relatedTarget == null || tr != DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
            setFocusing(true);
            p.onFocus(ctx.value);
          }
        }}
        style={!node.isNew && node.modified ? { borderColor: ctx.value.error ? 'red' : 'orange', borderWidth: '2px' } : {}}>
        <td style={{ width: '4%', backgroundColor: createRGB(p.level, 112) }}>
          {!node.isNew && <a className='me-3' href="#" style={{ visibility: ctx.readOnly ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();

            MessageModal.show({
              title: OperationMessage.Confirm.niceToString(),
              message: PSCMessage.PleaseConfirmYouWantToDeleteNode0WithAllSubNodes.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(ctx.value)}</strong>),
              buttons: "yes_no",
              icon: "warning",
              style: "warning",
            }).then(result => {
              if (result == 'yes') {
                Operations.API.deleteEntity(ctx.value, ProjectServiceOperation.Delete).then(() => {
                  Operations.notifySuccess();
                  p.onRefresh();
                });
              }
            });
          }}><FontAwesomeIcon icon="xmark-circle" color='gray' /></a>}
          {!node.isNew && <a href="#" style={{ visibility: !hasChild ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} /></a>}
          {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {BorderedText(ctx.subCtx(c => c.routeId))}
          {!node.isNew && isLockedByUser(node) && <div className='d-flex flex-column my-1'>
            <button className='btn btn-sm btn-outline-secondary mb-1' title={PSCMessage.AddChild.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var child = ProjectServiceEntity.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) });
              Operations.API.executeEntity(child, ProjectServiceOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>
            <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var sibling = ProjectServiceEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) });
              Operations.API.executeEntity(sibling, ProjectServiceOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
          </div>}
          {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
        </td>
        <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />), ctx.subCtx(g => g.title)) : BorderedText(ctx.subCtx(g => g.title), undefined, { minHeight: 50 })}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)}
            helpText={errorMsg(node, ctx.memberInfo(g => g.parent))}
            itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptions={{
              queryName: ProjectServiceEntity,
              orderOptions: [{ token: ProjectServiceEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectServiceEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                { token: ProjectServiceEntity.token(g => g.project), value: node.project, frozen: true },
                { token: ProjectServiceEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
              ]
            }} onChange={forceUpdate} />)}
          {ControlWithHelp(ctx.subCtx(g => g.owner), <ProjectMemberLine ctx={ctx.subCtx(g => g.owner)} project={node.project} onChange={forceUpdate} />)}
          {ControlWithHelp(ctx.subCtx(g => g.estimation), <AutoLine ctx={ctx.subCtx(g => g.estimation)}
            helpText={errorMsg(node, ctx.memberInfo(g => g.estimation))}
            readOnly={hasChild ? true : undefined}
            onChange={forceUpdate}
            extraButtons={() => p.hasWriteAccess && <button onClick={async e => {
              e.preventDefault();
              var model = ServiceEstimationModel.New({ startDate: p.project?.plannedStartDate!, endDate: p.project?.plannedEndDate! });
              Navigator.view(model).then(m => {
                if (!m)
                  return;
                node.estimation = m.totalValue;
                node.modified = true;
                p.onSaveAndRemoveLock(node);
              });
            }} className="sf-line-button input-group-text" >
              <FontAwesomeIcon icon="ellipsis" />
            </button>}
          />)}
        </td>
        <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.description), <TextAreaLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} />), ctx.subCtx(g => g.description)) : BorderedText(ctx.subCtx(g => g.description), undefined, { minHeight: 50 })}
        </td>
        <td style={{ width: '22%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.otherInformation), <TextAreaLine ctx={ctx.subCtx(g => g.otherInformation)} onChange={forceUpdate} />), ctx.subCtx(g => g.otherInformation)) : BorderedText(ctx.subCtx(g => g.otherInformation), undefined, { minHeight: 50 })}
        </td>
      </tr>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren key={n.id}
        hasWriteAccess={p.hasWriteAccess}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onSaveAndRemoveLock={p.onSaveAndRemoveLock}
        onRefresh={p.onRefresh}
        onFocus={e => p.onFocus(e)}
        connections={p.connections}
        project={p.project}
        nodes={p.nodes}
        typeHelp={p.typeHelp}
      />)}
    </>
  );
}

export default function ServiceEstimation(p: { ctx: TypeContext<ServiceEstimationModel> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var startD = ctx.value.startDate ? DateTime.fromISO(ctx.value.startDate) : undefined;
  var endD = ctx.value.endDate ? DateTime.fromISO(ctx.value.endDate) : undefined;

  ctx.value.numberOfWeeks = startD && endD ? Math.round(endD.diff(startD, 'weeks').weeks) : 0;
  ctx.value.totalValue = Math.ceil(ctx.value.numberOfWeeks * (ctx.value.hoursPerWeek ?? 0) / 8);

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.startDate)} onChange={forceUpdate} />
      <AutoLine ctx={ctx.subCtx(s => s.endDate)} onChange={forceUpdate} />
      <AutoLine ctx={ctx.subCtx(s => s.numberOfWeeks)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.hoursPerWeek)} onChange={forceUpdate} />
      <AutoLine ctx={ctx.subCtx(s => s.totalValue)} readOnly />
    </div>
  );
}

