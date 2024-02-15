import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import * as Finder from '@framework/Finder'
import * as Operations from '@framework/Operations'
import * as Navigator from '@framework/Navigator'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectGoalEntity, ProjectServiceEntity, ProjectServiceMessage, ProjectServiceOperation, ServiceEstimationModel } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { CollaboratedUsers, PSCConnnection } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine'
import { DateTime } from 'luxon'
import { useFetchInState } from '../../../../Framework/Signum/React/Navigator'

type ExpandMode = "ExpandAll" | "CollapseAll";

export function ProjectServices(p: { project: Lite<ProjectEntity> }) {

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const conn = useSignalRConnection("/api/Servicehub");
  const [focused, setFocused] = React.useState<ProjectServiceEntity | null>(null);
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ? conn?.invoke<PSCConnnection[]>("GetConnections", projectId) : null, [conn?.state, projectId], { avoidReset: true });
  var project = useFetchInState(p.project);
  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  const [expandMode, setExpandMode] = React.useState<ExpandMode | undefined>(undefined);

  const [focusedNode, setFocusedNode] = React.useState<ProjectServiceEntity | undefined>(undefined);


  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectServiceEntity[]) => Finder.fetchEntities({
    queryName: ProjectServiceEntity,
    filterOptions: [{ token: ProjectServiceEntity.token(p => p.entity.project), value: p.project }],
    orderOptions: [{ token: ProjectServiceEntity.token(p => p.entity.routeId), orderType: 'Ascending' }]
  }).then(list => {
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ProjectServiceEntity.New({ project: p.project });
    var editingItem = connections?.singleOrNull(c => c.focusedId != null && c.focusedId != "New" && is(c.user, user));
    var newItem = list.singleOrNull(d => d.id == editingItem?.focusedId);
    if (editingItem && newItem) {
      var oldItem = oldData?.single(d => d.id == editingItem?.focusedId)!;
      newItem.title = oldItem.title;
      newItem.parent = oldItem.parent;
      newItem.description = oldItem.description;
      newItem.owner = oldItem.owner;
      newItem.estimation = oldItem.estimation;
      newItem.otherInformation = oldItem.otherInformation;
    }
    setNewNodeSaved(false);
    list.push(newNode);
    return list;
  }), [p.project], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterService", projectId, user),
    exitGroup: co => co.send("ExitService", projectId),
    deps: [projectId]
  });

  useSignalRCallback(conn, "ServiceChanged", () => reloadNodes(), []);
  useSignalRCallback(conn, "ServiceUsersChanged", () => reloadConnections(), []);

  if (nodes === undefined || connections === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: ProjectServiceEntity) {
    if (!focused) {
      setFocused(node);
      conn?.send("SetFocus", projectId, node.id?.toString() ?? "New");
      return;
    }

    if (is(focused, node))
      return;

    if (!focused.isNew) {
      GraphExplorer.propagateAll(focused);
      if (focused.modified) {
        Operations.API.executeEntity(focused, ProjectServiceOperation.Save).then(g => {
          nodes?.remove(focused);
          nodes?.push(g.entity);
          setFocused(node);
          conn?.send("SetFocus", projectId, node.id?.toString() ?? "New");
          return;
        });
      }
    }
    setFocused(node);
    conn?.send("SetFocus", projectId, node.id?.toString() ?? "New");    
  }

  function handleSave(node: ProjectServiceEntity) {
    if (node.isNew)
      setNewNodeSaved(true);
    
    GraphExplorer.propagateAll(node);
    if (node.isNew || node.modified) {
      Operations.API.executeEntity(node, ProjectServiceOperation.Save).then(g => reloadNodes());
    }    
  }
  
  return (
    <div>
      <div className="row mb-1">
        <div className="col-sm-4 d-flex">
          <button className='btn btn-sm btn-outline-secondary' onClick={e => {
            e.preventDefault();
            setExpandMode('ExpandAll');
          }}>{PSCMessage.ExpandAll.niceToString()}</button>

          <button className='btn btn-sm btn-outline-secondary ms-2' onClick={e => {
            e.preventDefault();
            setExpandMode('CollapseAll');
          }}>{PSCMessage.CollapseAll.niceToString()}</button>

        </div>
        <div className="col-sm-8">
          <CollaboratedUsers connections={connections} />
        </div>
      </div>
      <table className="table">
        <thead className="table-secondary">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '5%' }} >{ProjectServiceEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '20%' }} >{ProjectServiceEntity.nicePropertyName(g => g.title)}</th>
            <th style={{ width: '10%' }} >{ProjectServiceEntity.nicePropertyName(g => g.parent)}</th>
            <th style={{ width: '20%' }} >{ProjectServiceEntity.nicePropertyName(g => g.description)}</th>
            <th style={{ width: '10%' }} >{ProjectServiceEntity.nicePropertyName(g => g.owner)}</th>
            <th style={{ width: '10%' }} >{ProjectServiceEntity.nicePropertyName(g => g.estimation)} ({ProjectServiceMessage.PD.niceToString()})</th>
            <th style={{ width: '20%' }} >{ProjectServiceEntity.nicePropertyName(g => g.otherInformation)}</th>
          </tr>
        </thead>
        <tbody>
          {nodes?.filter(g => g.parent == null || g.isNew).map(g => <NodeWithChildren key={g.id ?? "new"} node={g} allNodes={nodes} level={0}
            onSave={e => handleSave(e)} onRefresh={reloadNodes}
            onFocuse={e => handleFocus(e)}
            connections={connections ?? []}
            onExpand={() => setExpandMode(undefined)}
            expandMode={expandMode}
            project={project}
          />)}
        </tbody>
      </table>
    </div>
  );
}

function NodeWithChildren(p: {
  node: ProjectServiceEntity,
  allNodes: ProjectServiceEntity[],
  level: number,
  onRefresh: () => void,
  onSave: (n: ProjectServiceEntity) => void,
  onFocuse: (n: ProjectServiceEntity) => void,
  connections: PSCConnnection[],
  onExpand: () => void,
  expandMode?: ExpandMode,
  project?: ProjectEntity | null
}) {
  const forceUpdate = useForceUpdate();
  const [expandedItems, setExpandedItems] = React.useState<Array<ProjectServiceEntity>>([]);

  React.useEffect(() => {
    if (p.expandMode == 'ExpandAll')
      setExpandedItems([p.node]);
    else if (p.expandMode == 'CollapseAll')
      setExpandedItems([]);
  }, [p.expandMode]);

  var node = p.node;
  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.node.isNew && p.connections.some(c => c.focusedId == node.id?.toString() && !is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined });

  function isExpanded(node: ProjectServiceEntity): Boolean {
    return expandedItems.some(c => is(c, node))
  }
  
  return (
    <>
      <tr key={node.id} onFocus={e => !ctx.readOnly && p.onFocuse(node)} style={!node.isNew && node.modified ? { borderColor: 'orange', borderWidth: '2px' } : {}}>
        <td>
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
          {!node.isNew && <a href="#" style={{ marginLeft: p.level * 10, visibility: children(node, p.allNodes).length == 0 ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            p.onExpand();
            setExpandedItems(list => {
              if (list.some(l => is(l, node)))
                return [...list.filter(l => !is(l, node))];
              return [...list, node];
            });
          }}><FontAwesomeIcon icon={isExpanded(node) ? "chevron-down" : "chevron-right"} /></a>}
          {node.isNew && <a href="#" onClick={e => {
            e.preventDefault();
            p.onSave(node);
          }}><FontAwesomeIcon icon="check-circle" color='primary' size='2x' /></a>}
        </td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.routeId)} readOnly />
          {focusedUsers.length > 0 && <div className='d-flex' style={{ backgroundColor: focusedUsers.length > 1 && !node.isNew ? 'red' : undefined }}>
            {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)}
          </div>}

        </td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><EntityLine ctx={ctx.subCtx(g => g.parent)}
          findOptions={{
            queryName: ProjectServiceEntity,
            orderOptions: [{ token: ProjectServiceEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectServiceEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectServiceEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
            ]
          }} onChange={forceUpdate}/></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><ProjectMemberLine ctx={ctx.subCtx(g => g.owner)} project={node.project} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.estimation)} onChange={forceUpdate}
          extraButtons={() => <button onClick={async e => {
            e.preventDefault();
            var model = ServiceEstimationModel.New({ startDate: p.project?.plannedStartDate!, endDate: p.project?.plannedEndDate!});
            Navigator.view(model).then(m => {
              if (!m)
                return;
              node.estimation = m.totalValue;
              node.modified = true;
              p.onSave(node);
            });            
          }} className="sf-line-button input-group-text" >
              <FontAwesomeIcon icon="ellipsis" />
            </button>}

        /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.otherInformation)} onChange={forceUpdate} /></td>
      </tr>
      {isExpanded(node) && p.allNodes?.filter(g => !g.isNew && is(g.parent, node)).map(g => <NodeWithChildren key={g.id} node={g} allNodes={p.allNodes} level={p.level + 1}
        onSave={p.onSave}
        onRefresh={p.onRefresh}
        onFocuse={e => p.onFocuse(e)}
        connections={p.connections}
        onExpand={p.onExpand}
        expandMode={p.expandMode}
        project={p.project}
      />)}
    </>
  );
}

function children(node: ProjectServiceEntity, list?: ProjectServiceEntity[]): ProjectServiceEntity[] {
  return list?.filter(n => is(n.parent, node)) ?? [];
}

export default function ServiceEstimation(p: { ctx: TypeContext<ServiceEstimationModel> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var startD = ctx.value.startDate ? DateTime.fromISO(ctx.value.startDate) : undefined;
  var endD = ctx.value.endDate ? DateTime.fromISO(ctx.value.endDate) : undefined;

  ctx.value.numberOfWeeks = startD && endD ? Math.round(endD.diff(startD, 'weeks').weeks) : 0;
  ctx.value.totalValue = Math.ceil(ctx.value.numberOfWeeks * (ctx.value.hoursPerWeek ?? 0)/ 8);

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

