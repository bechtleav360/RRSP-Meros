import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import * as Finder from '@framework/Finder'
import * as Operations from '@framework/Operations'
import * as Navigator from '@framework/Navigator'
import { PSCMessage, ServiceTemplateEntity, ServiceTemplateOperation, ServiceEstimationModel, ProjectServiceMessage } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { CollaboratedUsers, PSCConnection } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { DateTime } from 'luxon'

export function ServiceTemplates() {

  const [expandedLevel, setExpandedLevel] = React.useState(1);
  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = `${ServiceTemplateEntity.typeName}`;
  const conn = useSignalRConnection("/api/pschub");
  const [focused, setFocused] = React.useState<ServiceTemplateEntity | null>(null);
  const [changedParents, setChangedParents] = React.useState<{ [parentId: string]: number }>({ 'Null': 0 });
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ServiceTemplateEntity[]) => Finder.fetchEntities({
    queryName: ServiceTemplateEntity,
    filterOptions: [
      { token: ServiceTemplateEntity.token(p => p.entity.project), value: null},
      { token: ServiceTemplateEntity.token(p => p.entity.parent), value: null }
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ServiceTemplateEntity.New();
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.title = oldItem.title;
      newItem.parent = oldItem.parent;
      newItem.description = oldItem.description;
      newItem.estimation = oldItem.estimation;
      newItem.otherInformation = oldItem.otherInformation;
    }
    setNewNodeSaved(false);
    list.push(newNode);
    return list;
  }), [changedParents['Null']], { avoidReset: true });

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

  if (nodes === undefined || connections === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: ServiceTemplateEntity) {
    if (!focused) {
      setFocused(node);
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      return;
    }

    if (is(focused, node))
      return;

    if (!focused.isNew && GraphExplorer.hasChanges(focused)) {
      Operations.API.executeEntity(focused, ServiceTemplateOperation.Save).then(g => {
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

  function handleSave(node: ServiceTemplateEntity) {
    if (node.isNew)
      setNewNodeSaved(true);
    
    if (node.isNew || GraphExplorer.hasChanges(node)) {
      Operations.API.executeEntity(node, ServiceTemplateOperation.Save).then(g => reloadNodes());
    }    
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
      </div>
      <table className="table " style={{ maxHeight: (window.visualViewport?.height ?? 600) - 220, overflow: 'auto', display: 'inline-block' }}>
        <thead className="table-secondary sticky-top">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '5%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '25%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.title)}</th>
            <th style={{ width: '10%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.parent)}</th>
            <th style={{ width: '25%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.description)}</th>
            <th style={{ width: '10%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.estimation)} ({ProjectServiceMessage.PD.niceToString()})</th>
            <th style={{ width: '20%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.otherInformation)}</th>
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
          />)}
        </tbody>
      </table>
    </div>
  );
}

function NodeWithChildren(p: {
  node: ServiceTemplateEntity,
  level: number,
  expandedLevel: number,
  parentsRefreshCount: { [parentId: string]: number }
  onRefresh: () => void,
  onSave: (n: ServiceTemplateEntity) => void,
  onFocuse: (n: ServiceTemplateEntity) => void,
  connections: PSCConnection[],
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const children = useAPI((signal, oldData?: ServiceTemplateEntity[]) => node.isNew ? Promise.resolve([]) : Finder.fetchEntities({
    queryName: ServiceTemplateEntity,
    filterOptions: [
      { token: ServiceTemplateEntity.token(p => p.entity.project), value: null },
      { token: ServiceTemplateEntity.token(p => p.entity.parent), value: node },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.title = oldItem.title;
      newItem.parent = oldItem.parent;
      newItem.description = oldItem.description;
      newItem.estimation = oldItem.estimation;
      newItem.otherInformation = oldItem.otherInformation;
    }
    return list;
  }), [p.parentsRefreshCount[node.id?.toString()!]], { avoidReset: true });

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
                Operations.API.deleteEntity(ctx.value, ServiceTemplateOperation.Delete).then(() => {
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
            queryName: ServiceTemplateEntity,
            orderOptions: [{ token: ServiceTemplateEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ServiceTemplateEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              { token: ServiceTemplateEntity.token(g => g.entity.project), value: null, frozen: true },
              { token: ServiceTemplateEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
            ]
          }} onChange={forceUpdate}/></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.estimation)} onChange={forceUpdate}
          extraButtons={() => <button onClick={async e => {
            e.preventDefault();
            var model = ServiceEstimationModel.New();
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

