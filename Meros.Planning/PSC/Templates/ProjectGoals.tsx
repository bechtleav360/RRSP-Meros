import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectGoalEntity, ProjectGoalOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { HelpIcon } from '../../../../Framework/Extensions/Signum.Help/HelpWidget'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'

export default function ProjectGoals(p: { project: Lite<ProjectEntity> }) {

  const [expandedLevel, setExpandedLevel] = React.useState(1);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectGoalEntity.typeName}${projectId}`;

  var hasWriteAccess = React.useMemo(() => ProjectGoalEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const conn = useSignalRConnection("/api/pschub");
  const [focused, setFocused] = React.useState<Lite<ProjectGoalEntity> | null>(null);
  const [newGoalSaved, setNewGoalSaved] = React.useState(false);
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectGoalEntity[]) => Finder.fetchEntities({
    queryName: ProjectGoalEntity,
    filterOptions: [
      { token: ProjectGoalEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var prevNewGoal = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newGoal = prevNewGoal && !newGoalSaved ? prevNewGoal : ProjectGoalEntity.New({ project: p.project });
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.title = oldItem.title;
      newItem.parent = oldItem.parent;
      newItem.description = oldItem.description;
      newItem.keyResults = oldItem.keyResults;
      newItem.deadline = oldItem.deadline;
      newItem.acceptedBy = oldItem.acceptedBy;
      newItem.otherInformation = oldItem.otherInformation;
    }
    setNewGoalSaved(false);
    if (hasWriteAccess)
      list.push(newGoal);
    return list;
  }), [p.project], { avoidReset: true });

  
  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadParents", (parents: string[]) => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectGoalEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = nodes.length > 0 ? TypeContext.root(nodes.first()) : null;

  function handleFocus(node: ProjectGoalEntity) {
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
      Operations.API.executeEntity(fn, ProjectGoalOperation.Save).then(g => {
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

  function handleSave(node: ProjectGoalEntity, sibling?: ProjectGoalEntity) {
    if (sibling) {
      Operations.API.executeEntity(node, ProjectGoalOperation.CreateSibling, toLite(sibling)).then(g => reloadNodes());
    }

    else {
      if (node.isNew)
        setNewGoalSaved(true);

      if (node.isNew || GraphExplorer.hasChanges(node)) {
        Operations.API.executeEntity(node, ProjectGoalOperation.Save).then(g => reloadNodes());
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
            <th style={{ width: '7%' }} >{ProjectGoalEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '20%' }} >{ProjectGoalEntity.nicePropertyName(g => g.title)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.title)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.parent)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.parent)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '19%' }} >{ProjectGoalEntity.nicePropertyName(g => g.description)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.description)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.keyResults)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.keyResults)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.deadline)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.deadline)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.acceptedBy)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.acceptedBy)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '10%' }} >{ProjectGoalEntity.nicePropertyName(g => g.otherInformation)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.otherInformation)} typeHelp={typeHelp} />}</th>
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
  node: ProjectGoalEntity,
  level: number,
  expandedLevel: number,
  onRefresh: () => void,
  onSave: (n: ProjectGoalEntity, s?: ProjectGoalEntity) => void,
  onFocus: (n: ProjectGoalEntity) => void,
  connections: PSCClient.PSCConnection[],
  nodes: ProjectGoalEntity[],
  focusedNode: Lite<ProjectGoalEntity> | null,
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
                Operations.API.deleteEntity(ctx.value, ProjectGoalOperation.Delete).then(() => {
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
              var child = ProjectGoalEntity.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) });
              p.onSave(child);
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>
            <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSave(node);
              var sibling = ProjectGoalEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) });
              p.onSave(sibling, node);
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
          </div>}
          {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
        </td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(1)} >{editMode ? FocusableItem(<TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />, 1) : BorderedText(ctx.subCtx(g => g.title))}</td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(2)} ><EntityLine ctx={ctx.subCtx(g => g.parent)} onChange={forceUpdate}
          itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }} 
          findOptions={{
            queryName: ProjectGoalEntity,
            orderOptions: [{ token: ProjectGoalEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectGoalEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              { token: ProjectGoalEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectGoalEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
            ]
          }} /></td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(3)} >{editMode ? FocusableItem(<TextAreaLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} />, 3) : BorderedText(ctx.subCtx(g => g.description))}</td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(4)} ><AutoLine ctx={ctx.subCtx(g => g.keyResults)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(5)} ><AutoLine ctx={ctx.subCtx(g => g.deadline)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(6)} ><ProjectMemberLine ctx={ctx.subCtx(g => g.acceptedBy)} project={node.project} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(7)} >{editMode ? FocusableItem(<TextAreaLine ctx={ctx.subCtx(g => g.otherInformation)} onChange={forceUpdate} />, 7) : BorderedText(ctx.subCtx(g => g.otherInformation))}</td>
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
