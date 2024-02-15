import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityStrip, EntityCombo } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, newMListElement, toLite } from '@framework/Signum.Entities'
import * as Finder from '@framework/Finder'
import * as Operations from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectGoalEntity, ProjectRequirementEntity, ProjectRequirementOperation, RequirementMessage } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCConnnection, CollaboratedUsers } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'

type ExpandMode = "ExpandAll" | "CollapseAll";

export default function ProjectRequirements(p: { project: Lite<ProjectEntity> }) {

  const forceUpedate = useForceUpdate()

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();

  const conn = useSignalRConnection("/api/requirementhub");
  const [focused, setFocused] = React.useState<ProjectRequirementEntity | null>(null);

  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ? conn?.invoke<PSCConnnection[]>("GetConnections", projectId) : null, [conn?.state, projectId], { avoidReset: true });

  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  const [expandMode, setExpandMode] = React.useState<ExpandMode | undefined>(undefined);

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectRequirementEntity[]) => Finder.fetchEntities({
    queryName: ProjectRequirementEntity,
    filterOptions: [{ token: ProjectRequirementEntity.token(p => p.entity.project), value: p.project }],
    orderOptions: [{ token: ProjectRequirementEntity.token(p => p.entity.routeId), orderType: 'Ascending' }]
  }).then(list => {
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ProjectRequirementEntity.New({ project: p.project, inOut: 'IN', origin: 'Internal', isFunctional: true });
    var editingItem = connections?.singleOrNull(c => c.focusedId != null && c.focusedId != "New" && is(c.user, user));
    var newItem = list.singleOrNull(d => d.id == editingItem?.focusedId);
    if (editingItem && newItem) {
      var oldItem = oldData?.single(d => d.id == editingItem?.focusedId)!;

      newItem.inOut = oldItem.inOut;
      newItem.origin = oldItem.origin;
      newItem.isFunctional = oldItem.isFunctional;
      newItem.title = oldItem.title;
      newItem.targetGoals = oldItem.targetGoals.map(tg => newMListElement(tg.element));
      newItem.parent = oldItem.parent;
      newItem.estimation = oldItem.estimation;
      newItem.order = oldItem.order;
      newItem.description = oldItem.description;
      newItem.testCase = oldItem.testCase;
      newItem.ideal = oldItem.ideal;
      newItem.goal = oldItem.goal;
      newItem.minimum = oldItem.minimum;
    }
    setNewNodeSaved(false);
    list.push(newNode);
    return list;
  }), [p.project], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterRequirement", projectId, user),
    exitGroup: co => co.send("ExitRequirement", projectId),
    deps: [projectId]
  });

  useSignalRCallback(conn, "RequirementChanged", () => reloadNodes(), []);
  useSignalRCallback(conn, "RequirementUsersChanged", () => reloadConnections(), []);

  const planRef = React.useRef<HTMLInputElement | null>(null);
  const riskRef = React.useRef<HTMLInputElement | null>(null);

  if (nodes === undefined || connections === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: ProjectRequirementEntity) {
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
        Operations.API.executeEntity(focused, ProjectRequirementOperation.Save).then(g => {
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

  function handleSave(node: ProjectRequirementEntity) {
    if (node.isNew)
      setNewNodeSaved(true);
    
    GraphExplorer.propagateAll(node);
    if (node.isNew || node.modified) {
      Operations.API.executeEntity(node, ProjectRequirementOperation.Save).then(g => reloadNodes());
    }    
  }
  var planValue = Math.round(nodes.sum(n => n.estimation?.max ?? 0) * (planRef.current ? Number(planRef.current.value) : 50) / 100 );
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
        <div className="col-sm-8 d-flex">
          <CollaboratedUsers connections={connections} />
        </div>
      </div>
      <fieldset>
        <legend>Summary</legend>
        <table className="table table-bordered my-2">
          <tbody>
            <tr>
              <th className="table-secondary" style={{ width: '7%' }}>{RequirementMessage.Minimum.niceToString()}</th>
              <td className="table-light" style={{ width: '10%' }}><strong>{nodes.sum(n => n.estimation?.min ?? 0)}</strong></td>
              <th className="table-secondary" style={{ width: '7%' }}>{RequirementMessage.Maximum.niceToString()}</th>
              <td className="table-light" style={{ width: '10%' }}><strong>{nodes.sum(n => n.estimation?.max ?? 0)}</strong></td>
              <th className="table-secondary" style={{ width: '7%' }}>{RequirementMessage.PlanValue.niceToString()}</th>
              <td className="table-light" style={{ width: '10%' }}><input className='' style={{ maxWidth: 40, border: 0 }} ref={planRef} type='number' defaultValue={50} onChange={forceUpedate} />% = <strong>{planValue}</strong></td>
              <th className="table-secondary" style={{ width: '7%' }}>{RequirementMessage.RiskFactor.niceToString()}</th>
              <td className="table-light"><input className='' style={{ maxWidth: 40, border: 0 }} ref={riskRef} type='number' defaultValue={25} onChange={forceUpedate} />% = <strong>{Math.round(planValue * (riskRef.current ? Number(riskRef.current.value) : 25) / 100 + planValue)}</strong></td>
            </tr>
          </tbody>
        </table>
      </fieldset>
      <table className="table">
        <thead className="table-secondary">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '5%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '5%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.inOut)}</th>
            <th style={{ width: '6%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.origin)}</th>
            <th style={{ width: '7%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.isFunctional)}</th>
            <th style={{ width: '10%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.title)}</th>
            <th style={{ width: '10%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.parent)}</th>
            <th style={{ width: '10%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.targetGoals)}</th>
            <th style={{ width: '7%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.estimation)}</th>
            <th style={{ width: '3%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.order)}</th>
            <th style={{ width: '9%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.description)}</th>
            <th style={{ width: '9%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.testCase)}</th>
            <th style={{ width: '5%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.ideal)}</th>
            <th style={{ width: '4%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.goal)}</th>
            <th style={{ width: '5%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.minimum)}</th>
          </tr>
        </thead>
        <tbody>
          {nodes?.filter(g => g.parent == null || g.isNew).map(g => <NodeWithChildren key={g.id ?? "new"} node={g} allNodes={nodes} level={0}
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
  node: ProjectRequirementEntity,
  allNodes: ProjectRequirementEntity[],
  level: number,
  onRefresh: () => void,
  onSave: (n: ProjectRequirementEntity) => void,
  onFocuse: (n: ProjectRequirementEntity) => void,
  connections: PSCConnnection[],
  onExpand: () => void,
  expandMode?: ExpandMode,
}) {
  const forceUpdate = useForceUpdate();
  const [expandedItems, setExpandedItems] = React.useState<Array<ProjectRequirementEntity>>([]);

  React.useEffect(() => {
    if (p.expandMode == 'ExpandAll')
      setExpandedItems([p.node]);
    else if (p.expandMode == 'CollapseAll')
      setExpandedItems([]);
  }, [p.expandMode]);

  var node = p.node;
  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.node.isNew && p.connections.some(c => c.focusedId == node.id?.toString() && !is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined });

  function isExpanded(node: ProjectRequirementEntity): Boolean {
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
                Operations.API.deleteEntity(ctx.value, ProjectRequirementOperation.Delete).then(() => {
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
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.inOut)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.origin)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.isFunctional)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><EntityLine ctx={ctx.subCtx(g => g.parent)} 
          findOptions={{
            queryName: ProjectRequirementEntity,
            orderOptions: [{ token: ProjectRequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectRequirementEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectRequirementEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
            ]
          }} onChange={forceUpdate}/></td>
        <td style={{ padding: '2px' }}><EntityStrip ctx={ctx.subCtx(g => g.targetGoals)}
          onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })} 
        findOptions={{
          queryName: ProjectGoalEntity,
          orderOptions: [{ token: ProjectGoalEntity.token(g => g.routeId), orderType: 'Ascending' }],
          filterOptions: [{ token: ProjectGoalEntity.token(g => g.project), value: node.project, frozen: true }]
          }} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><EntityCombo ctx={ctx.subCtx(g => g.estimation)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.order)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.testCase)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.ideal)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.goal)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.minimum)} onChange={forceUpdate} /></td>
      </tr>
      {isExpanded(node) && p.allNodes?.filter(g => !g.isNew && is(g.parent, node)).map(g => <NodeWithChildren key={g.id} node={g} allNodes={p.allNodes} level={p.level + 1}
        onSave={p.onSave}
        onRefresh={p.onRefresh}
        onFocuse={e => p.onFocuse(e)}
        connections={p.connections}
        onExpand={p.onExpand}
        expandMode={p.expandMode}
      />)}
    </>
  );
}

function children(node: ProjectRequirementEntity, list?: ProjectRequirementEntity[]): ProjectRequirementEntity[] {
  return list?.filter(n => is(n.parent, node)) ?? [];
}
