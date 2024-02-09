import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityStrip } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, liteKey, newMListElement, parseLite, toLite } from '@framework/Signum.Entities'
import * as Finder from '@framework/Finder'
import * as Navigator from '@framework/Navigator'
import * as Operations from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectGoalEntity, ProjectGoalOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, newLite } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { WBSMessage } from '../../WBS/Meros.Planning.WBS'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { GoalConnnection } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { PSCModal } from './PSCModal'

type ExpandMode = "ExpandAll" | "CollapseAll";

export default function ProjectGoals(p: { project: Lite<ProjectEntity> }) {

  const conn = useSignalRConnection("/api/goalhub");
  const [newGoalSaved, setNewGoalSaved] = React.useState(false);
  const [expandMode, setExpandMode] = React.useState<ExpandMode | undefined>(undefined);

  const [goals, reloadGoals] = useAPIWithReload((signal, oldData?: ProjectGoalEntity[]) => Finder.fetchEntities({
      queryName: ProjectGoalEntity,
      filterOptions: [{ token: ProjectGoalEntity.token(p => p.entity.project), value: p.project }],
    orderOptions: [{ token: ProjectGoalEntity.token(p => p.entity.routeId), orderType: 'Ascending' }]
  }).then(list => {
    var newGoal = ProjectGoalEntity.New({ project: p.project });
    var prevNewGoal = oldData?.singleOrNull(g => Boolean(g.isNew));
    if (prevNewGoal && !newGoalSaved) {
      newGoal.title = prevNewGoal.title;
      newGoal.parent = prevNewGoal.parent;
      newGoal.description = prevNewGoal.description;
      newGoal.summary = prevNewGoal.summary;
      newGoal.keyResults = prevNewGoal.keyResults;
      newGoal.deadline = prevNewGoal.deadline;
      newGoal.acceptedBy = prevNewGoal.acceptedBy;
      newGoal.otherInformation = prevNewGoal.otherInformation;
    }
    setNewGoalSaved(false);
    list.push(newGoal);
    return list;
  }), [p.project], { avoidReset: true });

  const user = toLite(AppContext.currentUser! as UserEntity);

  const projectId = p.project.id!.toString();

  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ? conn?.invoke<GoalConnnection[]>("GetConnections", projectId) : null, [conn?.state, projectId], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterGoal", projectId, user),
    exitGroup: co => co.send("ExitGoal", projectId),
    deps: [projectId]
  });

  React.useEffect(() => {

    if (goals === undefined)
      return;

    function updateModified() {
      goals?.forEach(g => {
        if (!g.isNew) {
          handleSave(g);
        }
      });
    }

    const handler = setInterval(() => {
      updateModified();
    }, 10000);

    return () => clearInterval(handler);

  }, [goals]);

  useSignalRCallback(conn, "GoalChanged", () => reloadGoals(), []);
  useSignalRCallback(conn, "GoalUsersChanged", () => reloadConnections(), []);

  if (goals === undefined || connections === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: ProjectGoalEntity) {
    conn?.send("SetFocus", projectId, node.id?.toString() ?? "New");    
  }

  function handleBlur(node: ProjectGoalEntity) {
    if (!node.isNew)
      handleSave(node);
  }

  function handleSave(node: ProjectGoalEntity) {
    if (node.isNew)
      setNewGoalSaved(true);
    
    GraphExplorer.propagateAll(node);
    if (node.isNew || node.modified) {
      Operations.API.executeEntity(node, ProjectGoalOperation.Save).then(g => reloadGoals());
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
        <div className="col-sm-8 d-flex">
          { connections?.map((c, i) => <SmallProfilePhoto className='me-1' key={i} user={c.user} />)}
        </div>
      </div>
      <table className="table">
        <thead className="table-secondary">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '4%' }} >{ProjectGoalEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '12%' }} >{ProjectGoalEntity.nicePropertyName(g => g.title)}</th>
            <th style={{ width: '9%' }} >{ProjectGoalEntity.nicePropertyName(g => g.parent)}</th>
            <th style={{ width: '15%' }} >{ProjectGoalEntity.nicePropertyName(g => g.description)}</th>
            <th style={{ width: '15%' }} >{ProjectGoalEntity.nicePropertyName(g => g.summary)}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.keyResults)}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.deadline)}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.acceptedBy)}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.otherInformation)}</th>
          </tr>
        </thead>
        <tbody>
          {goals?.filter(g => g.parent == null || g.isNew).map(g => <NodeWithChildren key={g.id ?? "new"} node={g} allNodes={goals} level={0}
            onSave={e => handleSave(e)} onRefresh={reloadGoals}
            onFocuse={e => handleFocus(e)}
            onBlur={e => handleBlur(e)}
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
  node: ProjectGoalEntity,
  allNodes: ProjectGoalEntity[],
  level: number,
  onRefresh: () => void,
  onSave: (n: ProjectGoalEntity) => void,
  onFocuse: (n: ProjectGoalEntity) => void,
  onBlur: (n: ProjectGoalEntity) => void,
  connections: GoalConnnection[],
  onExpand: () => void,
  expandMode?: ExpandMode,
}) {
  const [expandedItems, setExpandedItems] = React.useState<Array<ProjectGoalEntity>>([]);

  React.useEffect(() => {
    if (p.expandMode == 'ExpandAll')
      setExpandedItems([p.node]);
    else if (p.expandMode == 'CollapseAll')
      setExpandedItems([]);
  }, [p.expandMode]);

  var node = p.node;
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None' });

  function isExpanded(node: ProjectGoalEntity): Boolean {
    return expandedItems.some(c => is(c, node))
  }
  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  
  return (
    <>
      <tr key={node.id} onFocus={e => p.onFocuse(node)} onBlur={e => p.onBlur(node)}>
        <td>
          {!node.isNew && <a className='me-3' href="#" onClick={e => {
            e.preventDefault();

            MessageModal.show({
              title: OperationMessage.Confirm.niceToString(),
              message: PSCMessage.PleaseConfirmYouWantToDeleteNode0WithAllSubNodes.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(ctx.value)}</strong>),
              buttons: "yes_no",
              icon: "warning",
              style: "warning",
            }).then(result => {
              if (result == 'yes') {
                Operations.API.deleteEntity(ctx.value, ProjectGoalOperation.Delete).then(() => {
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
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.title)} /></td>
        <td style={{ padding: '2px' }}><EntityLine ctx={ctx.subCtx(g => g.parent)}
          findOptions={{
            queryName: ProjectGoalEntity,
            orderOptions: [{ token: ProjectGoalEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectGoalEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectGoalEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
            ]
          }} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.description)} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.summary)} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.keyResults)} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.deadline)} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.acceptedBy)} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.otherInformation)} /></td>
      </tr>
      {isExpanded(node) && p.allNodes?.filter(g => !g.isNew && is(g.parent, node)).map(g => <NodeWithChildren key={g.id} node={g} allNodes={p.allNodes} level={p.level + 1}
        onSave={p.onSave}
        onRefresh={p.onRefresh}
        onFocuse={e => p.onFocuse(e)}
        onBlur={e => p.onBlur(e)}
        connections={p.connections}
        onExpand={p.onExpand}
        expandMode={p.expandMode}
      />)}
    </>
  );
}

function children(node: ProjectGoalEntity, list?: ProjectGoalEntity[]): ProjectGoalEntity[] {
  return list?.filter(n => is(n.parent, node)) ?? [];
}
