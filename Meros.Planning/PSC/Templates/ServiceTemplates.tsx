import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { PSCMessage, ServiceTemplateEntity, ServiceTemplateOperation, ServiceEstimationModel, ProjectServiceMessage } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { DateTime } from 'luxon'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'

export function ServiceTemplates() {

  const [expandedLevel, setExpandedLevel] = React.useState(1);
  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = `${ServiceTemplateEntity.typeName}`;
  var hasWriteAccess = React.useMemo(() => ServiceTemplateEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  const conn = useSignalRConnection("/api/pschub");
  const [focused, setFocused] = React.useState<Lite<ServiceTemplateEntity> | null>(null);
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ServiceTemplateEntity[]) => Finder.fetchEntities({
    queryName: ServiceTemplateEntity,
    filterOptions: [
      { token: ServiceTemplateEntity.token(p => p.entity.project), value: null},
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
    if (hasWriteAccess)
      list.push(newNode);
    return list;
  }), [], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadParents", (parents: string[]) => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  if (nodes === undefined || connections === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: ServiceTemplateEntity) {
    if (!hasWriteAccess)
      return;

    if (!focused) {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      return;
    }

    if (is(focused, node))
      return;

    if (focused.id == null) {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      return;
    }

    var fn = nodes?.singleOrNull(n => is(n, focused));
    if (fn != null && GraphExplorer.hasChanges(fn)) {
      Operations.API.executeEntity(fn, ServiceTemplateOperation.Save).then(g => {
        setFocused(toLite(node, node.isNew));
        var index = nodes?.findIndex(n => n.id == fn!.id);
        if (index === undefined || index == -1)
          throw "Saved node not found : " + fn!.routeId;

        nodes![index] = g.entity;
        conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      });
    } else {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
    }
  }

  function handleSave(node: ServiceTemplateEntity, sibling?: ServiceTemplateEntity) {
    if (sibling) {
      Operations.API.executeEntity(node, ServiceTemplateOperation.CreateSibling, toLite(sibling)).then(g => reloadNodes());
    }

    else {
      if (node.isNew)
        setNewNodeSaved(true);

      if (node.isNew || GraphExplorer.hasChanges(node)) {
        Operations.API.executeEntity(node, ServiceTemplateOperation.Save).then(g => reloadNodes());
      }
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
        <thead className="table-light sticky-top">
          <tr>
            <th style={{ width: '4%' }} ></th>
            <th style={{ width: '7%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '25%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.title)}</th>
            <th style={{ width: '10%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.parent)}</th>
            <th style={{ width: '25%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.description)}</th>
            <th style={{ width: '10%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.estimation)} ({ProjectServiceMessage.PD.niceToString()})</th>
            <th style={{ width: '19%' }} >{ServiceTemplateEntity.nicePropertyName(g => g.otherInformation)}</th>
          </tr>
        </thead>
        <tbody>
          {nodes?.filter(n => n.parent == null || n.isNew).map(g => <NodeWithChildren key={g.id ?? g.temporalId}
            hasWriteAccess={hasWriteAccess}
            node={g}
            level={1}
            expandedLevel={expandedLevel}
            onSave={(e, s?) => handleSave(e, s)}
            onRefresh={reloadNodes}
            onFocus={e => handleFocus(e)}
            connections={connections ?? []}
            nodes={nodes}
            focusedNode={focused}
          />)}
        </tbody>
      </table>
    </div>
  );
}

function NodeWithChildren(p: {
  hasWriteAccess: boolean,
  node: ServiceTemplateEntity,
  level: number,
  expandedLevel: number,
  onRefresh: () => void,
  onSave: (n: ServiceTemplateEntity, s?: ServiceTemplateEntity) => void,
  onFocus: (n: ServiceTemplateEntity) => void,
  connections: PSCClient.PSCConnection[],
  nodes: ServiceTemplateEntity[],
  focusedNode: Lite<ServiceTemplateEntity> | null,
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const [focusing, setFocusing] = React.useState(false);
  const [clickedColumn, setClickedColumn] = React.useState(0);
  const children = p.nodes.filter(n => is(n.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (is(p.focusedNode, node) || node.isNew);

  function FocusableItem(child: React.ReactElement, index: number) {
    if (index == clickedColumn)
      return <AutoFocus >{child}</AutoFocus>
    return child;
  }

  function BorderedText(ctx: TypeContext<string | null>) {

    return <div className=''>
      <div className='form-control form-control-sm' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, whiteSpace: 'pre-wrap' }}>
        {ctx.value}
      </div>
    </div>
  }

  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && p.connections.some(c => c.focusedId == node.id?.toString() && !is(c.user, toLite(AppContext.currentUser! as UserEntity)))) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

  return (
    <>
      <tr key={node.id} className='form-control-sm'
        onBlur={e => setFocusing(false)}
        onFocus={e => {
          if (!ctx.readOnly && !focusing && !is(node, p.focusedNode)) {
            setFocusing(true);
            p.onFocus(node);
          }
        }}
        onClick={e => {
          if (!ctx.readOnly && !focusing && !is(node, p.focusedNode)) {
            setFocusing(true);
            p.onFocus(node);
          }
        }}
        style={!node.isNew && node.modified ? { borderColor: 'orange', borderWidth: '2px' } : {}}>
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
          {!node.isNew && <a href="#" style={{ visibility: !hasChild ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} /></a>}
          {node.isNew && <a href="#" onClick={e => {
            e.preventDefault();
            p.onSave(node);
          }}><FontAwesomeIcon icon="check-circle" color='primary' size='2x' /></a>}
        </td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >{BorderedText(ctx.subCtx(c => c.routeId))}
          {!node.isNew && is(p.focusedNode, node) && <div className='d-flex flex-column my-1'>
            <button className='btn btn-sm btn-outline-secondary mb-1' title={PSCMessage.AddChild.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSave(node);
              var child = ServiceTemplateEntity.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) });
              p.onSave(child);
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>
            <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSave(node);
              var sibling = ServiceTemplateEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) });
              p.onSave(sibling, node);
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
          </div>}
          {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
        </td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(1)} >
          {editMode ? FocusableItem(<TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />, 1) : BorderedText(ctx.subCtx(g => g.title))}</td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(2)} ><EntityLine ctx={ctx.subCtx(g => g.parent)}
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
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(3)} >
          {editMode ? FocusableItem(<TextAreaLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} />, 3) : BorderedText(ctx.subCtx(g => g.description))}</td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(4)} ><AutoLine ctx={ctx.subCtx(g => g.estimation)} onChange={forceUpdate}
          readOnly={hasChild ? true : undefined}
          extraButtons={() => p.hasWriteAccess && <button onClick={async e => {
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
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(5)} >
          {editMode ? FocusableItem(<TextAreaLine ctx={ctx.subCtx(g => g.otherInformation)} onChange={forceUpdate} />, 5) : BorderedText(ctx.subCtx(g => g.otherInformation))}</td>
      </tr>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren key={n.id}
        hasWriteAccess={p.hasWriteAccess}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onSave={p.onSave}
        onRefresh={p.onRefresh}
        onFocus={e => p.onFocus(e)}
        connections={p.connections}
        nodes={p.nodes}
        focusedNode={p.focusedNode}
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

