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
import { GraphExplorer, MemberInfo } from '@framework/Reflection'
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
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, WorkPackageConfigurationEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk'
import { DateTime } from 'luxon'
import { DropdownList } from 'react-widgets'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils } from '../../../../Framework/Signum/React/Globals'

interface SprintInfo {
  id: number | null;
  name: string;
}

export default function ProjectWorkPackages(p: { project: Lite<ProjectEntity> }) {

  const forceUpdate = useForceUpdate();

  const [expandedLevel, setExpandedLevel] = React.useState(1);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectWorkPackageEntity.typeName}${projectId}`;

  var hasWriteAccess = React.useMemo(() => ProjectWorkPackageEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const conn = useSignalRConnection("/api/pschub");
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
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.title = oldItem.title;
        newItem.parent = oldItem.parent;
        newItem.description = oldItem.description;
        newItem.purpose = oldItem.purpose;
        newItem.requirements = [...oldItem.requirements];
        newItem.minimumEffort = oldItem.minimumEffort;
        newItem.riskDrivenEffort = oldItem.riskDrivenEffort;
        newItem.plannedEffort = oldItem.plannedEffort;
        newItem.assignedTo = oldItem.assignedTo;
        newItem.deliverables = [...oldItem.deliverables];
        newItem.prerequisites = [...oldItem.prerequisites];
        newItem.risks = [...oldItem.risks];
        newItem.type = oldItem.type;
        newItem.sprintNumber = oldItem.sprintNumber;
        newItem.weekNumber = oldItem.weekNumber;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewWorkPackage = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newWorkPackage = prevNewWorkPackage && prevNewWorkPackage.saving != 'saved' ? prevNewWorkPackage : ProjectWorkPackageEntity.New({ project: p.project });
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

  var sprints = React.useMemo(() => {
    if (configuration == null)
      return [];
    var start = configuration?.startDate ? DateTime.fromISO(configuration.startDate).startOf('week') : DateTime.now().startOf('week');
    var end = DateTime.now().endOf('year');
    var list: SprintInfo[] = [{ id: null, name: " - " }];
    var sn = 1;
    while (start < end) {
      var sprintEnd = start.plus({ week: configuration?.weeksPerSprint }).minus({ day: -1 });
      list.push({ id: sn, name: WorkPackageMessage.Sprint0From1To2.niceToString(sn, start.toLocaleString(), sprintEnd.toLocaleString()) });
      start = sprintEnd.plus({ day: 1 });
      sn++;
    };
    return list;
  }, [configuration]);

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectWorkPackageEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined || configuration === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = nodes.length > 0 ? TypeContext.root(nodes.first()) : null;

  function handleFocus(node: ProjectWorkPackageEntity) {
    if (!hasWriteAccess)
      return;

    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProjectWorkPackageEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = /*delay().then(() =>*/ Operations.API.executeEntity(cloned, ProjectWorkPackageOperation.Save)/*)*/.then(g => {
        node.saving = "saved"
        forceUpdate();
        if (lite.id)
          conn?.send("RemoveLock", hubKey, lite);
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    } else {
      conn?.send("RemoveLock", hubKey, lite);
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
      <div className='w-100 border' style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', display: 'inline-block' }}>
        <table className="table">
          <tbody>
            {nodes?.filter(n => n.parent == null || n.isNew).map(n => <NodeWithChildren key={n.id ?? n.temporalId}
              hasWriteAccess={hasWriteAccess}
              node={n}
              level={1}
              expandedLevel={expandedLevel}
              onRefresh={reloadNodes}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={e => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              nodes={nodes}
              typeHelp={typeHelp}
              configuration={configuration}
              sprints={sprints}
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
  onFocus: (n: ProjectWorkPackageEntity) => void,
  onSaveAndRemoveLock: (n: ProjectWorkPackageEntity) => void,
  connections: PSCClient.PSCConnection[],
  nodes: ProjectWorkPackageEntity[],
  typeHelp?: TypeHelpEntity,
  configuration?: WorkPackageConfigurationEntity | null,
  sprints: SprintInfo[],
}) {
  var node = p.node;
  const user = toLite(AppContext.currentUser! as UserEntity);
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const [focusing, setFocusing] = React.useState(false);

  const [clickedColumn, setClickedColumn] = React.useState(0);
  const [clickedItem, setClickedItem] = React.useState<string | null>(null);
  const children = p.nodes.filter(n => is(n.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node) || focusing || node.isNew);

  function isReadOnly(entity: ProjectWorkPackageEntity) {
    return !entity.isNew && p.connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && !is(c.user, user)) ? true : undefined;
  }

  function isLockedByUser(entity: ProjectWorkPackageEntity) {
    return !entity.isNew && p.connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && is(c.user, user)) ? true : undefined;
  }

  function FocusableItem(child: React.ReactElement, ctx: TypeContext<any | null>) {
    if (clickedItem == ctx.niceName())
      return <AutoFocus >{child}</AutoFocus>
    return child;
  }

  function BorderedText(ctx: TypeContext<any | null>, text?: string, extraStyle?: React.CSSProperties) {

    return <div className='form-group form-group-sm' onClick={e => setClickedItem(ctx.niceName())}>
      <label className="label-sm">{ctx.niceName()}</label> {isLockedByUser(node) && <HelpIcon ctx={ctx} typeHelp={p.typeHelp}></HelpIcon>}
      <div className='form-control form-control-sm' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, whiteSpace: 'pre-wrap', ...extraStyle}}>
        {text ?? ctx.value}
      </div>
    </div>
  }

  function ControlWithHelp(ctx: TypeContext<any>, child: React.ReactNode) {
    return <div className='form-group form-group-sm'>
      <label className="label-sm">{ctx.niceName()}</label> {isLockedByUser(node) && <HelpIcon ctx={ctx} typeHelp={p.typeHelp}></HelpIcon>}
      {child}
      {errorMsg(node, ctx.memberInfo())}
    </div>
  }

  function errorMsg(node: ProjectWorkPackageEntity, mi: MemberInfo) {
    var ms = node.error;
    var field = mi.name.toLowerCase();
    var errMsg = ms && ms[field] && ms[field].length > 0 ? ms[field] : undefined;
    if (!errMsg)
      return null;
    return <span className='text-danger' style={{ fontSize: 14 }}>{errMsg}</span>
  }

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node)) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;
  return (
    <>
      <tr key={node.id} className='form-control-sm'

        onBlur={e => {
          if (e.relatedTarget == null || DomUtils.closest(e.target, "tr") != DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
            setFocusing(false);
            p.onSaveAndRemoveLock(ctx.value);
          }
        }}

        onClick={e => {
          if (!ctx.readOnly)
            setFocusing(true);
        }}

        onFocus={e => {
          var tr = DomUtils.closest(e.target, "tr")!;

          if (e.relatedTarget == null || tr != DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
            setFocusing(true);
            p.onFocus(ctx.value);
          }
        }}
        style={!node.isNew && node.modified ? { borderColor: ctx.value.error ? 'red' : 'orange', borderWidth: '2px' } : {}}>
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
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-circle-down" : "chevron-circle-right"} /></a>}
          {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >{BorderedText(ctx.subCtx(c => c.routeId))}
          {!node.isNew && isLockedByUser(node) && <div className='d-flex flex-column my-1'>
            <button className='btn btn-sm btn-outline-secondary mb-1' title={PSCMessage.AddChild.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var child = ProjectWorkPackageEntity.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) });
              Operations.API.executeEntity(child, ProjectWorkPackageOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>
            <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var sibling = ProjectWorkPackageEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) });
              Operations.API.executeEntity(sibling, ProjectWorkPackageOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
          </div>}
          {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
        </td>
        <td style={{ width: '24%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(1)} >
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />), ctx.subCtx(g => g.title)) : BorderedText(ctx.subCtx(g => g.title), undefined, { minHeight: 50 })}
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.sprintNumber), <DropdownList
            data={p.sprints}
            dataKey={'id'}
            textField='name'
            defaultValue={node.sprintNumber ? p.sprints?.single(sp => sp.id == node.sprintNumber).name : undefined}
            onChange={value => {
              if (typeof value != 'string') {
                node.sprintNumber = value.id;
                node.modified = true;
                forceUpdate();
              }
            }} />), ctx.subCtx(g => g.sprintNumber)) : BorderedText(ctx.subCtx(g => g.sprintNumber), node.sprintNumber ? p.sprints?.single(sp => sp.id == node.sprintNumber).name : undefined, { paddingLeft: 5 })}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(2)} >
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
        <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(3)} >
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.description), <TextAreaLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} />), ctx.subCtx(g => g.description)) : BorderedText(ctx.subCtx(g => g.description), undefined, { minHeight: 50 })}
          {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.purpose), <TextAreaLine ctx={ctx.subCtx(g => g.purpose)} onChange={forceUpdate} />), ctx.subCtx(g => g.purpose)) : BorderedText(ctx.subCtx(g => g.purpose), undefined, { minHeight: 50 })}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(4)} >{ControlWithHelp(ctx.subCtx(g => g.requirements), <EntityStrip ctx={ctx.subCtx(g => g.requirements)} onChange={forceUpdate}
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
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} onClick={e => setClickedColumn(7)} >
          {!p.configuration?.hideWeekNumber && ControlWithHelp(ctx.subCtx(g => g.weekNumber), <AutoLine ctx={ctx.subCtx(g => g.weekNumber)} />)}
          {ControlWithHelp(ctx.subCtx(g => g.prerequisites), <EntityStrip ctx={ctx.subCtx(g => g.prerequisites)} onChange={forceUpdate}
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
      </tr>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren key={n.id}
        hasWriteAccess={p.hasWriteAccess}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onRefresh={p.onRefresh}
        onFocus={e => p.onFocus(e)}
        onSaveAndRemoveLock={p.onSaveAndRemoveLock}
        connections={p.connections}
        nodes={p.nodes}
        typeHelp={p.typeHelp}
        configuration={p.configuration}
        sprints={p.sprints}
      />)}
    </>
  );
}
