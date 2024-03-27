import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectGoalEntity, ProjectAssumptionEntity, ProjectAssumptionOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { CollaboratedUsers, PSCClient } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'

export default function ProjectAssumptions(p: { project: Lite<ProjectEntity> }) {
  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectAssumptionEntity.typeName}${projectId}`;

  var hasWriteAccess = React.useMemo(() => ProjectAssumptionEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const conn = useSignalRConnection("/api/pschub");
  const [focused, setFocused] = React.useState<Lite<ProjectAssumptionEntity> | null>(null);
  const [changedParents, setChangedParents] = React.useState<{ [parentId: string]: number }>({ 'Null': 0 });
  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectAssumptionEntity[]) => Finder.fetchEntities({
    queryName: ProjectAssumptionEntity,
    filterOptions: [{ token: ProjectAssumptionEntity.token(p => p.entity.project), value: p.project }],
    orderOptions: [{ token: ProjectAssumptionEntity.token(p => p.entity.number), orderType: 'Ascending' }]
  }).then(list => {
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ProjectAssumptionEntity.New({ project: p.project });
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.title = oldItem.title;
      newItem.description = oldItem.description;
      newItem.validatedBy = oldItem.validatedBy;
      newItem.deadline = oldItem.deadline;
      newItem.validationStatus = oldItem.validationStatus;
      newItem.otherInformation= oldItem.otherInformation;
      newItem.isRisk = oldItem.isRisk;
    }
    setNewNodeSaved(false);
    if (hasWriteAccess)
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

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectAssumptionEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();


  var ctx = nodes.length > 0 ? TypeContext.root(nodes.first()) : null;

  function handleFocus(node: ProjectAssumptionEntity) {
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
      Operations.API.executeEntity(fn, ProjectAssumptionOperation.Save).then(g => {
        setFocused(toLite(node, node.isNew));
        var index = nodes?.findIndex(n => n.id == fn!.id);
        if (index === undefined || index == -1)
          throw "Saved node not found : " + fn!.number;

        nodes![index] = g.entity;
        conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      });
    } else {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
    }
  }


  function handleSave(node: ProjectAssumptionEntity) {
    if (node.isNew)
      setNewNodeSaved(true);
    
    if (node.isNew || GraphExplorer.hasChanges(node)) {
      Operations.API.executeEntity(node, ProjectAssumptionOperation.Save).then(g => reloadNodes());
    }    
  }

  return (
    <div>
      <div className="row mb-1">
        <div className="col-sm-4 d-flex">          
        </div>
        <div className="col-sm-8 d-flex">
          <CollaboratedUsers connections={connections} />
        </div>
      </div>
      <table className="table " style={{ maxHeight: (window.visualViewport?.height ?? 600) - 220, overflow: 'auto', display: 'inline-block' }}>
        <thead className="table-light sticky-top">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '5%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.number)} </th>
            <th style={{ width: '20%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.title)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.title)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '20%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.description)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.description)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '13%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.validatedBy)} {ctx && <HelpIcon ctx={ctx.subCtx(p => p.validatedBy)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '8%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.deadline)}{ctx && <HelpIcon ctx={ctx.subCtx(p => p.deadline)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '9%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.validationStatus)}{ctx && <HelpIcon ctx={ctx.subCtx(p => p.validationStatus)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '15%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.otherInformation)}{ctx && <HelpIcon ctx={ctx.subCtx(p => p.otherInformation)} typeHelp={typeHelp} />}</th>
            <th style={{ width: '5%' }} >{ProjectAssumptionEntity.nicePropertyName(g => g.isRisk)}{ctx && <HelpIcon ctx={ctx.subCtx(p => p.isRisk)} typeHelp={typeHelp} />}</th>
          </tr>
        </thead>
        <tbody>
          {nodes?.map(g => <NodeWithChildren key={g.id ?? g.temporalId}
            hasWriteAccess={hasWriteAccess}
            node={g}
            level={0}
            parentsRefreshCount={changedParents}
            onSave={e => handleSave(e)}
            onRefresh={reloadNodes}
            onFocuse={e => handleFocus(e)}
            connections={connections ?? []}
          />)}
        </tbody>
      </table>
    </div>
  );
}

function NodeWithChildren(p: {
  hasWriteAccess: boolean,
  node: ProjectAssumptionEntity,
  level: number,
  parentsRefreshCount: { [parentId: string]: number }
  onRefresh: () => void,
  onSave: (n: ProjectAssumptionEntity) => void,
  onFocuse: (n: ProjectAssumptionEntity) => void,
  connections: PSCClient.PSCConnection[],
}) {
  const forceUpdate = useForceUpdate();
  var node = p.node;
  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && p.connections.some(c => c.focusedId == node.id?.toString() && !is(c.user, toLite(AppContext.currentUser! as UserEntity)))) ? true : undefined });
  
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
