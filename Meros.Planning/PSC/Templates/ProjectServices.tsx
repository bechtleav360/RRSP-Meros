import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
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
import { CollaboratedUsers, PSCConnection } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine'
import { DateTime } from 'luxon'
import { useFetchInState } from '../../../../Framework/Signum/React/Navigator'
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';
import * as HelpClient from '@extensions/Signum.Help/HelpClient';

export function ProjectServices(p: { project: Lite<ProjectEntity> }) {

  const [expandedLevel, setExpandedLevel] = React.useState(1);
  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectServiceEntity.typeName}${projectId}`;
  const conn = useSignalRConnection("/api/pschub");
  const [focused, setFocused] = React.useState<ProjectServiceEntity | null>(null);
  const [changedParents, setChangedParents] = React.useState<{ [parentId: string]: number }>({ 'Null': 0 });
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  var project = useFetchInState(p.project);
  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectServiceEntity[]) => Finder.fetchEntities({
    queryName: ProjectServiceEntity,
    filterOptions: [
      {token: ProjectServiceEntity.token(p => p.entity.project), value: p.project},
      { token: ProjectServiceEntity.token(p => p.entity.parent), value: null }
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ProjectServiceEntity.New({ project: p.project });
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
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
  }), [p.project, changedParents['Null']], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadParents", (parents: string[]) => {
    setChangedParents(oldDic => {
      var newDic = { ...oldDic };
      parents.forEach(pn => {
        newDic[pn] = (newDic[pn] ?? 0) + 1;
      });
      return { ...newDic };
    });
  }, []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectServiceEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = TypeContext.root(nodes.first());

  function handleFocus(node: ProjectServiceEntity) {
    if (!focused) {
      setFocused(node);
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      return;
    }

    if (is(focused, node))
      return;

    if (!focused.isNew && GraphExplorer.hasChanges(focused)) {
      Operations.API.executeEntity(focused, ProjectServiceOperation.Save).then(g => {
        setChangedParents(oldDic => {
          var newDic = { ...oldDic };
          var parentId = g.entity.parent?.id?.toString() ?? 'Null';
          newDic[parentId] = (newDic[parentId] ?? 0) + 1;
          return { ...newDic };
        });
        setFocused(node);
        conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
        return;
      });
    }

    setFocused(node);
    conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");    
  }

  function handleSave(node: ProjectServiceEntity) {
    if (node.isNew)
      setNewNodeSaved(true);
    
    if (node.isNew || GraphExplorer.hasChanges(node)) {
      Operations.API.executeEntity(node, ProjectServiceOperation.Save).then(g => reloadNodes());
    }    
  }

  function handleImport(e: React.MouseEvent) {
    e.preventDefault();
    Operations.API.executeLite(p.project, ProjectServiceOperation.ImportServiceTemplate).then(r => {
      Operations.notifySuccess();
      setChangedParents(oldDic => {
        var newDic = { ...oldDic };
        newDic['Null'] = newDic['Null'] + 1;
        return { ...newDic };
      });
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
        <div className="col-sm-2 d-flex justify-content-end">
          <button className='btn btn-sm btn-outline-secondary ' onClick={handleImport}>{PSCMessage.ImportFromServiceTemplate.niceToString()}</button>
        </div>
      </div>
      <table className="table " style={{ maxHeight: (window.visualViewport?.height ?? 600) - 220, overflow: 'auto', display: 'inline-block' }}>
        <thead className="table-secondary sticky-top">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '5%' }} >{ProjectServiceEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '20%' }} >{ProjectServiceEntity.nicePropertyName(g => g.title)} <HelpIcon ctx={ctx.subCtx(p => p.title)} typeHelp={typeHelp} /></th>
            <th style={{ width: '10%' }} >{ProjectServiceEntity.nicePropertyName(g => g.parent)} <HelpIcon ctx={ctx.subCtx(p => p.parent)} typeHelp={typeHelp} /></th>
            <th style={{ width: '20%' }} >{ProjectServiceEntity.nicePropertyName(g => g.description)} <HelpIcon ctx={ctx.subCtx(p => p.description)} typeHelp={typeHelp} /></th>
            <th style={{ width: '10%' }} >{ProjectServiceEntity.nicePropertyName(g => g.owner)} <HelpIcon ctx={ctx.subCtx(p => p.owner)} typeHelp={typeHelp} /></th>
            <th style={{ width: '10%' }} >{ProjectServiceEntity.nicePropertyName(g => g.estimation)} ({ProjectServiceMessage.PD.niceToString()}) <HelpIcon ctx={ctx.subCtx(p => p.estimation)} typeHelp={typeHelp} /></th>
            <th style={{ width: '20%' }} >{ProjectServiceEntity.nicePropertyName(g => g.otherInformation)} <HelpIcon ctx={ctx.subCtx(p => p.otherInformation)} typeHelp={typeHelp} /></th>
          </tr>
        </thead>
        <tbody>
          {nodes?.map(g => <NodeWithChildren key={g.id ?? "new"}
            node={g}
            level={1}
            expandedLevel={expandedLevel}
            parentsRefreshCount={changedParents}
            onSave={e => handleSave(e)} onRefresh={reloadNodes}
            onFocuse={e => handleFocus(e)}
            connections={connections ?? []}
            project={project}
          />)}
        </tbody>
      </table>
    </div>
  );
}

function NodeWithChildren(p: {
  node: ProjectServiceEntity,
  level: number,
  expandedLevel: number,
  parentsRefreshCount: { [parentId: string]: number }
  onRefresh: () => void,
  onSave: (n: ProjectServiceEntity) => void,
  onFocuse: (n: ProjectServiceEntity) => void,
  connections: PSCConnection[],
  project?: ProjectEntity | null
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const children = useAPI((signal, oldData?: ProjectServiceEntity[]) => node.isNew ? Promise.resolve([]) : Finder.fetchEntities({
    queryName: ProjectServiceEntity,
    filterOptions: [
      { token: ProjectServiceEntity.token(p => p.entity.project), value: node.project },
      { token: ProjectServiceEntity.token(p => p.entity.parent), value: node },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.title = oldItem.title;
      newItem.parent = oldItem.parent;
      newItem.description = oldItem.description;
      newItem.owner = oldItem.owner;
      newItem.estimation = oldItem.estimation;
      newItem.otherInformation = oldItem.otherInformation;
    }
    return list;
  }), [node.project, p.parentsRefreshCount[node.id?.toString()!]], { avoidReset: true });

  if (children === undefined)
    return null;

  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.node.isNew && p.connections.some(c => c.focusedId == node.id?.toString() && !is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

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
          {!node.isNew && <a href="#" style={{ visibility: children.length == 0 ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} /></a>}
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
          itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }} 
          findOptions={{
            queryName: ProjectServiceEntity,
            orderOptions: [{ token: ProjectServiceEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectServiceEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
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
      {isExpanded && children.map(n => <NodeWithChildren key={n.id}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        parentsRefreshCount={p.parentsRefreshCount}
        onSave={p.onSave}
        onRefresh={p.onRefresh}
        onFocuse={e => p.onFocuse(e)}
        connections={p.connections}
        project={p.project}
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

