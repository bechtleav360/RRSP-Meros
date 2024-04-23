import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine, EntityStrip, EntityCombo } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectDeliverableEntity, ProjectRequirementEntity } from '../../PSC/Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers } from '../../PSC/PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { HelpIcon } from '../../../../Framework/Extensions/Signum.Help/HelpWidget'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { PlanningRoleEntity, ProjectTeamEntity } from '../../Base/Meros.Planning.Base'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, WorkPackageConfigurationEntity } from '../Meros.Planning.WorkPackage'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk'

export default function ProjectWorkPackages(p: { project: Lite<ProjectEntity> }) {

  const [expandedLevel, setExpandedLevel] = React.useState(1);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectWorkPackageEntity.typeName}${projectId}`;

  var hasWriteAccess = React.useMemo(() => ProjectWorkPackageEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const conn = useSignalRConnection("/api/pschub");
  const [focused, setFocused] = React.useState<Lite<ProjectWorkPackageEntity> | null>(null);
  const [newWorkPackageSaved, setNewWorkPackageSaved] = React.useState(false);
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectWorkPackageEntity[]) => Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [
      { token: ProjectWorkPackageEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var prevNewWorkPackage = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newWorkPackage = prevNewWorkPackage && !newWorkPackageSaved ? prevNewWorkPackage : ProjectWorkPackageEntity.New({ project: p.project });
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.title = oldItem.title;
      newItem.parent = oldItem.parent;
      newItem.description = oldItem.description;
      newItem.purpose = oldItem.purpose;
      newItem.requirements = [...oldItem.requirements];
      newItem.minimumEffort = oldItem.minimumEffort;
      newItem.riskDrivenEffort= oldItem.riskDrivenEffort;
      newItem.plannedEffort = oldItem.plannedEffort;
      newItem.assignedTo = oldItem.assignedTo;
      newItem.deliverables = [...oldItem.deliverables];
      newItem.predecessors = [...oldItem.predecessors];
      newItem.risks = [...oldItem.risks];
      newItem.type = oldItem.type;
      newItem.sprintNumber = oldItem.sprintNumber;
      newItem.weekNumber = oldItem.weekNumber;
    }
    setNewWorkPackageSaved(false);
    if (hasWriteAccess)
      list.push(newWorkPackage);
    return list;
  }), [p.project], { avoidReset: true });

  var configuration = useAPI(() => Finder.fetchEntities({
    queryName: WorkPackageConfigurationEntity,
    filterOptions: [
      { token: WorkPackageConfigurationEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => list.singleOrNull()), [p.project]);
  
  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadParents", (parents: string[]) => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectWorkPackageEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined || configuration === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = nodes.length > 0 ? TypeContext.root(nodes.first()) : null;

  function handleFocus(node: ProjectWorkPackageEntity) {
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
      Operations.API.executeEntity(fn, ProjectWorkPackageOperation.Save).then(g => {
        setFocused(toLite(node, node.isNew));
        var index = nodes?.findIndex(n => n.id == fn!.id);
        //if (index === undefined || index == -1)
        //  throw "Saved node not found : " + fn!.routeId;

        //nodes![index] = g.entity;
        conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
        reloadNodes();
      });
    } else {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
    }
  }

  function handleSave(node: ProjectWorkPackageEntity, sibling?: ProjectWorkPackageEntity) {
    if (sibling) {
      Operations.API.executeEntity(node, ProjectWorkPackageOperation.CreateSibling, toLite(sibling)).then(g => reloadNodes());
    }

    else {
      if (node.isNew)
        setNewWorkPackageSaved(true);

      if (node.isNew || GraphExplorer.hasChanges(node)) {
        Operations.API.executeEntity(node, ProjectWorkPackageOperation.Save).then(g => reloadNodes());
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
      <div className='w-100 border' style={{ maxHeight: (window.visualViewport?.height ?? 600) - 220, overflow: 'auto', display: 'inline-block' }}>
        <table className="table">
          <tbody>
            {nodes?.filter(n => n.parent == null || n.isNew).map(n => <NodeWithChildren key={n.id ?? n.temporalId}
              hasWriteAccess={hasWriteAccess}
              node={n}
              level={1}
              expandedLevel={expandedLevel}
              onSave={(e, s?) => handleSave(e, s)}
              onRefresh={reloadNodes}
              onFocus={e => handleFocus(e)}
              connections={connections ?? []}
              nodes={nodes}
              focusedNode={focused}
              typeHelp={typeHelp}
              configuration={configuration}
            />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodeWithChildren(p: {
  hasWriteAccess: boolean,
  node: ProjectWorkPackageEntity,
  level: number,
  expandedLevel: number,
  onRefresh: () => void,
  onSave: (n: ProjectWorkPackageEntity, s?: ProjectWorkPackageEntity) => void,
  onFocus: (n: ProjectWorkPackageEntity) => void,
  connections: PSCClient.PSCConnection[],
  nodes: ProjectWorkPackageEntity[],
  focusedNode: Lite<ProjectWorkPackageEntity> | null,
  typeHelp?: TypeHelpEntity,
  configuration?: WorkPackageConfigurationEntity | null,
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

    return <div className='form-group form-group-sm'>
      <label className="label-sm">{ctx.niceName()}</label> {is(node, p.focusedNode) && <HelpIcon ctx={ctx} typeHelp={p.typeHelp}></HelpIcon>}
      <div className='form-control form-control-sm' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, whiteSpace: 'pre-wrap' }}>
        {ctx.value}
      </div>
    </div>
  }

  function ControlWithHelp(ctx: TypeContext<any>, child: React.ReactNode) {
    return <div className='form-group form-group-sm'>
      <label className="label-sm">{ctx.niceName()}</label> {is(node, p.focusedNode) && <HelpIcon ctx={ctx} typeHelp={p.typeHelp}></HelpIcon>}
      {child}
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
        <td style={{ width: '4%' }}>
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
                Operations.API.deleteEntity(ctx.value, ProjectWorkPackageOperation.Delete).then(() => {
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
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >{BorderedText(ctx.subCtx(c => c.routeId))}
          {!node.isNew && is(p.focusedNode, node) && <div className='d-flex flex-column my-1'>
            <button className='btn btn-sm btn-outline-secondary mb-1' title={PSCMessage.AddChild.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSave(node);
              var child = ProjectWorkPackageEntity.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) });
              p.onSave(child);
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>
            <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSave(node);
              var sibling = ProjectWorkPackageEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) });
              p.onSave(sibling, node);
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
          </div>}
          {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
        </td>
        <td style={{ width: '20%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(1)} >
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />), 1) : BorderedText(ctx.subCtx(g => g.title))}
        </td>
        <td style={{ width: '10%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(2)} >
          {ControlWithHelp(ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)} onChange={forceUpdate}
            itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptions={{
              queryName: ProjectWorkPackageEntity,
              orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectWorkPackageEntity.token(g => g.project), value: node.project, frozen: true },
                { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }} />)}
          {ControlWithHelp(ctx.subCtx(g => g.type), <AutoLine ctx={ctx.subCtx(g => g.type)} onChange={forceUpdate} />)}
          {ControlWithHelp(ctx.subCtx(g => g.assignedTo), <EntityLine ctx={ctx.subCtx(g => g.assignedTo)} onChange={forceUpdate}
            itemHtmlAttributes={{ style: { maxWidth: 130, whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptionsDictionary={{
              [PlanningRoleEntity.typeName]: { queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(g => g.project), value: node.project, frozen: true }] },
              [ProjectTeamEntity.typeName]: { queryName: ProjectTeamEntity, filterOptions: [{ token: ProjectTeamEntity.token(g => g.project), value: node.project, frozen: true }] }
            }} />)}
        </td>
        <td style={{ width: '19%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(3)} >
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.description), <TextAreaLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} />), 3) : BorderedText(ctx.subCtx(g => g.description))}
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.purpose), <TextAreaLine ctx={ctx.subCtx(g => g.purpose)} onChange={forceUpdate} />), 3) : BorderedText(ctx.subCtx(g => g.purpose))}
        </td>
        <td style={{ width: '10%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(4)} >{ControlWithHelp(ctx.subCtx(g => g.requirements), <EntityStrip ctx={ctx.subCtx(g => g.requirements)} onChange={forceUpdate}
          onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
          onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
          findOptions={{
          queryName: ProjectRequirementEntity,
          orderOptions: [{ token: ProjectRequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
          filterOptions: [
            { token: ProjectRequirementEntity.token(g => g.project), value: node.project, frozen: true },
            { token: ProjectRequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
          ]
        }} />)}</td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(5)} >
          {ControlWithHelp(ctx.subCtx(g => g.minimumEffort), <AutoLine ctx={ctx.subCtx(g => g.minimumEffort)} onChange={forceUpdate} readOnly={hasChild ? true : undefined} />)}
          {ControlWithHelp(ctx.subCtx(g => g.riskDrivenEffort), <AutoLine ctx={ctx.subCtx(g => g.riskDrivenEffort)} onChange={forceUpdate} readOnly={hasChild ? true : undefined} />)}
          {ControlWithHelp(ctx.subCtx(g => g.plannedEffort), <AutoLine ctx={ctx.subCtx(g => g.plannedEffort)} readOnly />)}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(6)} >
          {ControlWithHelp(ctx.subCtx(g => g.deliverables), <EntityStrip ctx={ctx.subCtx(g => g.deliverables)} onChange={forceUpdate}
            onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
            queryName: ProjectDeliverableEntity,
            orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectDeliverableEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectDeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
            ]
          }} />)}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(7)} >
          {ControlWithHelp(ctx.subCtx(g => g.sprintNumber), <AutoLine ctx={ctx.subCtx(g => g.sprintNumber)} />)}
          {!p.configuration?.hideWeekNumber && ControlWithHelp(ctx.subCtx(g => g.weekNumber), <AutoLine ctx={ctx.subCtx(g => g.weekNumber)} />)}
          {ControlWithHelp(ctx.subCtx(g => g.predecessors), <EntityStrip ctx={ctx.subCtx(g => g.predecessors)} onChange={forceUpdate}
            onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
            queryName: ProjectWorkPackageEntity,
            orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectWorkPackageEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
              { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
            ]
          }} />)}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(8)} >
          {ControlWithHelp(ctx.subCtx(g => g.risks), <EntityStrip ctx={ctx.subCtx(g => g.risks)} onChange={forceUpdate}
            onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: ProjectRiskEntity,
              filterOptions: [
                { token: ProjectRiskEntity.token(g => g.project), value: node.project, frozen: true },
              ]
            }} />)}
        </td>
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
        typeHelp={p.typeHelp}
        configuration={p.configuration}
      />)}
    </>
  );
}
