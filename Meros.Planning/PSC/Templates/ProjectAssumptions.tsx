import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import * as Finder from '@framework/Finder'
import * as Operations from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectGoalEntity, ProjectAssumptionEntity, ProjectAssumptionOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCConnnection, CollaboratedUsers } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';

type ExpandMode = "ExpandAll" | "CollapseAll";

export default function ProjectAssumptions(p: { project: Lite<ProjectEntity> }) {
  const user = toLite(AppContext.currentUser! as UserEntity);

  const projectId = p.project.id!.toString();

  const conn = useSignalRConnection("/api/assumptionhub");
  const [focused, setFocused] = React.useState<ProjectAssumptionEntity | null>(null);
  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  const [expandMode, setExpandMode] = React.useState<ExpandMode | undefined>(undefined);
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ? conn?.invoke<PSCConnnection[]>("GetConnections", projectId) : null, [conn?.state, projectId], { avoidReset: true });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectAssumptionEntity[]) => Finder.fetchEntities({
    queryName: ProjectAssumptionEntity,
    filterOptions: [{ token: ProjectAssumptionEntity.token(p => p.entity.project), value: p.project }],
    orderOptions: [{ token: ProjectAssumptionEntity.token(p => p.entity.number), orderType: 'Ascending' }]
  }).then(list => {
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ProjectAssumptionEntity.New({ project: p.project });
    var editingItem = connections?.singleOrNull(c => c.focusedId != null && c.focusedId != "New" && is(c.user, user));
    var newItem = list.singleOrNull(d => d.id == editingItem?.focusedId);
    if (editingItem && newItem) {
      var oldItem = oldData?.single(d => d.id == editingItem?.focusedId)!;
      newItem.title = oldItem.title;
      newItem.description = oldItem.description;
      newItem.validatedBy = oldItem.validatedBy;
      newItem.deadline = oldItem.deadline;
      newItem.validationStatus = oldItem.validationStatus;
      newItem.otherInformation= oldItem.otherInformation;
      newItem.isRisk = oldItem.isRisk;
    }
    setNewNodeSaved(false);
    list.push(newNode);
    return list;
  }), [p.project], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterAssumption", projectId, user),
    exitGroup: co => co.send("ExitAssumption", projectId),
    deps: [projectId]
  });

  useSignalRCallback(conn, "AssumptionChanged", () => reloadNodes(), []);
  useSignalRCallback(conn, "AssumptionUsersChanged", () => reloadConnections(), []);

  if (nodes === undefined || connections === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: ProjectAssumptionEntity) {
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
        Operations.API.executeEntity(focused, ProjectAssumptionOperation.Save).then(g => {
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

  function handleSave(node: ProjectAssumptionEntity) {
    if (node.isNew)
      setNewNodeSaved(true);
    
    GraphExplorer.propagateAll(node);
    if (node.isNew || node.modified) {
      Operations.API.executeEntity(node, ProjectAssumptionOperation.Save).then(g => reloadNodes());
    }    
  }
  var ctx = TypeContext.root(nodes.first());

  return (
    <div>
      <div className="row mb-1">
        <div className="col-sm-4 d-flex">          
        </div>
        <div className="col-sm-8 d-flex">
          <CollaboratedUsers connections={connections} />
        </div>
      </div>
      <table className="table">
        <thead className="table-secondary">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '5%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.number)} </th>
            <th style={{ width: '20%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.title)} <HelpIcon ctx={ctx.subCtx(p => p.title)} /></th>
            <th style={{ width: '20%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.description)} <HelpIcon ctx={ctx.subCtx(p => p.description)} /></th>
            <th style={{ width: '13%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.validatedBy)} <HelpIcon ctx={ctx.subCtx(p => p.validatedBy)} /> </th>
            <th style={{ width: '8%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.deadline)}<HelpIcon ctx={ctx.subCtx(p => p.deadline)} /></th>
            <th style={{ width: '9%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.validationStatus)}<HelpIcon ctx={ctx.subCtx(p => p.validationStatus)} /></th>
            <th style={{ width: '15%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.otherInformation)}<HelpIcon ctx={ctx.subCtx(p => p.otherInformation)} /></th>
            <th style={{ width: '5%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.isRisk)}<HelpIcon ctx={ctx.subCtx(p => p.isRisk)} /></th>
          </tr>
        </thead>
        <tbody>
          {nodes?.map(g => <NodeWithChildren key={g.id ?? "new"} node={g} allNodes={nodes} level={0}
            onSave={e => handleSave(e)} onRefresh={reloadNodes}
            onFocuse={e => handleFocus(e)}
            connections={connections ?? []}
            onExpand={() => setExpandMode(undefined)}
            expandMode={expandMode}
          />)}
        </tbody>
      </table>
    </div>
  );
}

function NodeWithChildren(p: {
  node: ProjectAssumptionEntity,
  allNodes: ProjectAssumptionEntity[],
  level: number,
  onRefresh: () => void,
  onSave: (n: ProjectAssumptionEntity) => void,
  onFocuse: (n: ProjectAssumptionEntity) => void,
  connections: PSCConnnection[],
  onExpand: () => void,
  expandMode?: ExpandMode,
}) {
  const forceUpdate = useForceUpdate();
  const [expandedItems, setExpandedItems] = React.useState<Array<ProjectAssumptionEntity>>([]);

  React.useEffect(() => {
    if (p.expandMode == 'ExpandAll')
      setExpandedItems([p.node]);
    else if (p.expandMode == 'CollapseAll')
      setExpandedItems([]);
  }, [p.expandMode]);

  var node = p.node;
  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.node.isNew && p.connections.some(c => c.focusedId == node.id?.toString() && !is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined });
  
  function isExpanded(node: ProjectAssumptionEntity): Boolean {
    return expandedItems.some(c => is(c, node))
  }
  
  return (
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
              Operations.API.deleteEntity(ctx.value, ProjectAssumptionOperation.Delete).then(() => {
                Operations.notifySuccess();
                p.onRefresh();
              });
            }
          });
        }}><FontAwesomeIcon icon="xmark-circle" color='gray' /></a>}
        {node.isNew && <a href="#" onClick={e => {
          e.preventDefault();
          p.onSave(node);
        }}><FontAwesomeIcon icon="check-circle" color='primary' size='2x' /></a>}
      </td>
      <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.number)} readOnly />
        {focusedUsers.length > 0 && <div className='d-flex' style={{ backgroundColor: focusedUsers.length > 1 && !node.isNew ? 'red' : undefined }}>
          {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)}
        </div>}
      </td>
      <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} /></td>
      <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} /></td>
      <td style={{ padding: '2px' }}><ProjectMemberLine ctx={ctx.subCtx(g => g.validatedBy)} project={node.project} onChange={forceUpdate} /></td>
      <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.deadline)} onChange={forceUpdate} /></td>
      <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.validationStatus)} onChange={forceUpdate} /></td>
      <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.otherInformation)} onChange={forceUpdate} /></td>
      <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.isRisk)} onChange={forceUpdate} /></td>
    </tr>
  );
}
