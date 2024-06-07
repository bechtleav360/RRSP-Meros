import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine, EntityStrip } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectDeliverableEntity, ProjectRequirementEntity } from '../../PSC/Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo, toNumberFormat } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, BorderedHtml, isLockedByUser, isReadOnly, BorderedText, FocusableItem, ControlWithHelp, handleDelete, createRGB } from '../../PSC/PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { HelpIcon } from '../../../../Framework/Extensions/Signum.Help/HelpWidget'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { PlanningRoleEntity, ProjectTeamEntity } from '../../Base/Meros.Planning.Base'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, WorkPackageConfigurationEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk'
import { DateTime } from 'luxon'
import { DropdownList } from 'react-widgets'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, classes } from '../../../../Framework/Signum/React/Globals'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { Color } from '../../../../Framework/Signum/React/Basics/Color'
import PlanningRole from '../../Base/Templates/PlanningRole'
import { configurations } from '../../../../Framework/Extensions/Signum.Files/Components/FileDownloader'

interface SprintInfo {
  id: number | null;
  name: string;
}

export default function ProjectWorkPackages(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }) {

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

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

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

  function handleFocus(node: Entity) {
    if (!hasWriteAccess)
      return;

    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProjectWorkPackageEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectWorkPackageOperation.Save).then(g => {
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
        <div className="col-sm-4 d-flex justify-content-end">
          <button className="btn btn-sm btn-outline-primary" onClick={e => {
            e.preventDefault();
            MessageModal.show({
              title: WorkPackageMessage.Summary.niceToString(),
              message: <WorkPackagesSummary workPackages={nodes} configuration={configuration} />,
              size: 'lg',
              style: 'info',
              buttons: 'ok'
            })
          }}>{WorkPackageMessage.Summary.niceToString()}</button>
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
  typeHelp: TypeHelpEntity | null | undefined,
  configuration?: WorkPackageConfigurationEntity | null,
  sprints: SprintInfo[],
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const [focusing, setFocusing] = React.useState(false);

  const [clickedItem, setClickedItem] = React.useState<string | null>(null);
  const children = p.nodes.filter(n => is(n.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || focusing || node.isNew);

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

  var levelColor = createRGB(p.level, 112);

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
        <td style={{ width: '4%', backgroundColor: levelColor }}>
          {!node.isNew && <a className='me-3' href="#" style={{ visibility: ctx.readOnly ? 'hidden' : undefined }} onClick={e => handleDelete(e, node, ProjectWorkPackageOperation.Delete.key, p.onRefresh, p.connections, p.nodes)}>
            <FontAwesomeIcon icon="xmark-circle" color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {!node.isNew && <a href="#" style={{ visibility: !hasChild ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-circle-down" : "chevron-circle-right"} color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {BorderedText(ctx.subCtx(c => c.routeId))}
          {!node.isNew && isLockedByUser(node, p.connections) && <div className='d-flex flex-column my-1'>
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
        <td style={{ width: '24%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == clickedItem) : BorderedText(ctx.subCtx(g => g.title), setClickedItem, undefined, { minHeight: 50 })}
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.sprintNumber), <DropdownList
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
            }} />, p.connections, p.typeHelp), ctx.subCtx(g => g.sprintNumber).niceName() == clickedItem) : BorderedText(ctx.subCtx(g => g.sprintNumber), setClickedItem, node.sprintNumber ? p.sprints?.single(sp => sp.id == node.sprintNumber).name : undefined, { paddingLeft: 5 })}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)} onChange={forceUpdate}
            itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptions={{
              queryName: ProjectWorkPackageEntity,
              orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectWorkPackageEntity.token(g => g.project), value: node.project, frozen: true },
                { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.type), <AutoLine ctx={ctx.subCtx(g => g.type)} onChange={forceUpdate} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.assignedTo), <EntityLine ctx={ctx.subCtx(g => g.assignedTo)} onChange={forceUpdate}
            readOnly={hasChild ? true : undefined}
            itemHtmlAttributes={{ style: { maxWidth: 130, whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(g => g.project), value: node.project, frozen: true }] }}
          />, p.connections, p.typeHelp)}
        </td>
        <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={forceUpdate}
            initiallyFocused={ctx.subCtx(g => g.description).niceName() == clickedItem}
            small
            toolbarButtons={() => <div />}
            spellCheck
          />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == clickedItem) : BorderedHtml(ctx.subCtx(g => g.description), setClickedItem, { minHeight: 50 })}
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.purpose), <HtmlEditorLine ctx={ctx.subCtx(g => g.purpose)} onBlur={forceUpdate}
            initiallyFocused={ctx.subCtx(g => g.purpose).niceName() == clickedItem}
            small
            toolbarButtons={() => <div />}
            spellCheck
          />, p.connections, p.typeHelp), ctx.subCtx(g => g.purpose).niceName() == clickedItem) : BorderedHtml(ctx.subCtx(g => g.purpose), setClickedItem, { minHeight: 50 })}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(node, ctx.subCtx(g => g.requirements), <EntityStrip ctx={ctx.subCtx(g => g.requirements)} onChange={forceUpdate}
          onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
          onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
          findOptions={{
            queryName: ProjectRequirementEntity,
            orderOptions: [{ token: ProjectRequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectRequirementEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectRequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.startDate), <AutoLine ctx={ctx.subCtx(g => g.startDate)} readOnly />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.endDate), <AutoLine ctx={ctx.subCtx(g => g.endDate)} readOnly />, p.connections, p.typeHelp)}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(node, ctx.subCtx(g => g.minimumEffort), <AutoLine ctx={ctx.subCtx(g => g.minimumEffort)} onChange={forceUpdate} readOnly={hasChild ? true : undefined} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.riskDrivenEffort), <AutoLine ctx={ctx.subCtx(g => g.riskDrivenEffort)} onChange={forceUpdate} readOnly={hasChild ? true : undefined} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.plannedEffort), <AutoLine ctx={ctx.subCtx(g => g.plannedEffort)} readOnly />, p.connections, p.typeHelp)}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(node, ctx.subCtx(g => g.deliverables), <EntityStrip ctx={ctx.subCtx(g => g.deliverables)} onChange={forceUpdate}
            onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: ProjectDeliverableEntity,
              orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectDeliverableEntity.token(g => g.project), value: node.project, frozen: true },
                { token: ProjectDeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.risks), <EntityStrip ctx={ctx.subCtx(g => g.risks)} onChange={forceUpdate}
            onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: ProjectRiskEntity,
              filterOptions: [
                { token: ProjectRiskEntity.token(g => g.project), value: node.project, frozen: true },
              ]
            }} />, p.connections, p.typeHelp)}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {!p.configuration?.hideWeekNumber && ControlWithHelp(node, ctx.subCtx(g => g.weekNumber), <AutoLine ctx={ctx.subCtx(g => g.weekNumber)} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.prerequisites), <EntityStrip ctx={ctx.subCtx(g => g.prerequisites)} onChange={forceUpdate}
            onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
            onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: ProjectWorkPackageEntity,
              orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectWorkPackageEntity.token(g => g.project), value: node.project, frozen: true },
                { token: ProjectWorkPackageEntity.token(g => g.entity).expression("Children").notAny(), value: node, frozen: true },
                { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              ]
            }} />, p.connections, p.typeHelp)}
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

function WorkPackagesSummary(p: { workPackages: ProjectWorkPackageEntity[], configuration: WorkPackageConfigurationEntity | null | undefined }) {
  const forceUpdate = useForceUpdate();

  var roles = useAPI(() => Finder.fetchEntities({
    queryName: PlanningRoleEntity,
    filterOptions: [
      { token: PlanningRoleEntity.token(pr => pr.entity), operation: 'IsIn', value: p.workPackages.map(wp => wp.assignedTo).notNull().distinctBy(r => r.id?.toString()!) },
    ]
  }).then(list => list.toMap(l => l.id!)), [], { avoidReset: true });

  if (roles === undefined)
    return JavascriptMessage.loading.niceToString();


  if (p.workPackages.filter(wp => !wp.isNew).some(wp => !wp.startDate || !wp.endDate))
    return <div className='alert alert-warning'>{WorkPackageMessage.PlanningDataIsNotCompletedFirstSavePlanningInTheWorkPackageDiagram.niceToString()}</div>

  var startDate = p.workPackages.min(wp => wp.startDate)!;
  var endDate = p.workPackages.max(wp => wp.endDate)!;
  var duration = Math.ceil(DateTime.fromISO(endDate).diff(DateTime.fromISO(startDate), 'weeks').weeks);
  if (p.configuration?.planTolerance) {
    endDate = DateTime.fromISO(endDate).plus({ 'weeks': p.configuration.planTolerance * duration }).endOf('week').toISODate()!;
    duration = Math.ceil(DateTime.fromISO(endDate).diff(DateTime.fromISO(startDate), 'weeks').weeks);
  }
  var totalAssignedCapacity = p.workPackages.sum(wp => wp.plannedEffort ?? 5);
  var percentFormat = toNumberFormat("percent");
  var decimalFormat = toNumberFormat("0.0");

  return (<div>

    <div className="row">
      <div className="col-sm-6 pe-0">
        <table className="table table-bordered my-2">
          <tbody>
            <tr>
              <th className="table-primary" style={{ width: '25%' }}>{ProjectWorkPackageEntity.nicePropertyName(wp => wp.startDate)}</th>
              <td className="" style={{ width: '25%' }} ><strong>{ISO2Local(startDate)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary" >{ProjectWorkPackageEntity.nicePropertyName(wp => wp.endDate)}</th>
              <td className="" ><strong>{ISO2Local(p.workPackages.max(wp => wp.endDate)!)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary" >{WorkPackageMessage.EndDateWithBuffer0.niceToString(percentFormat.format(p.configuration?.planTolerance ?? 0))}</th>
              <td className="" ><strong>{ISO2Local(endDate)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary" >{WorkPackageMessage.Duration.niceToString()}</th>
              <td className="" ><strong>{decimalFormat.format(duration)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary" >{WorkPackageMessage.NumberOfIterations.niceToString()}</th>
              <td className="" ><strong>{Math.ceil(duration / (p.configuration?.weeksPerSprint ?? 3))}</strong></td>
            </tr>
            <tr>
              <th className="table-primary" >{`${ProjectWorkPackageEntity.nicePropertyName(wp => wp.minimumEffort)} (${WorkPackageMessage.PD.niceToString()})`}</th>
              <td className="" ><strong>{p.workPackages.sum(wp => wp.minimumEffort ?? 5)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary" >{`${ProjectWorkPackageEntity.nicePropertyName(wp => wp.riskDrivenEffort)} (${WorkPackageMessage.PD.niceToString()})`}</th>
              <td className="" ><strong>{p.workPackages.sum(wp => wp.riskDrivenEffort ?? 5)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary" >{`${ProjectWorkPackageEntity.nicePropertyName(wp => wp.plannedEffort)} (${WorkPackageMessage.PD.niceToString()})`}</th>
              <td className="" ><strong>{p.workPackages.sum(wp => wp.plannedEffort ?? 5)}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="col-sm-6">
      </div>
    </div>

    <div className="row">
      <div className="col-sm-12">
        <table className="table table-bordered table-striped my-2">
          <thead className="table-primary">
            <tr>
              <th className="" style={{ width: '25%' }}>{WorkPackageMessage.RoleName.niceToString()}</th>
              <th className="" style={{ width: '25%' }}>{WorkPackageMessage.AssignedCapacityPD.niceToString()}</th>
              <th className="" style={{ width: '25%' }}>{WorkPackageMessage.AllocatedCapacityPD.niceToString()}</th>
              <th className="" style={{ width: '25%' }}>{WorkPackageMessage.NumberOfWorkPackages.niceToString()}</th>
            </tr>
          </thead>
          <tbody >
            {p.workPackages.orderBy(wp => wp.assignedTo).groupBy(wp => wp.assignedTo ? getToString(wp.assignedTo) : "Null").map(gr => {
              var assignedCapacity = gr.elements.sum(wp => wp.plannedEffort ?? 5);
              var textClass = gr.key == "Null" ? 'text-danger' : '';
              return <tr key={gr.key}>
                <td className={classes(textClass)} ><strong>{gr.key == "Null" ? WorkPackageMessage.Unassigned.niceToString() : gr.key}</strong></td>
                <td className={classes(textClass, "text-end")} ><strong>{`${assignedCapacity},  ${percentFormat.format(assignedCapacity / totalAssignedCapacity)}`}</strong ></td>
                <td className={classes(textClass, "text-end")} ><strong>{gr.key == "Null" ? "" : decimalFormat.format(roles!.get(gr.elements.first().assignedTo?.id!)?.capacityPerWeek! * duration)}</strong></td>
                <td className={classes(textClass, "text-end")} ><strong>{`${gr.elements.length},  ${percentFormat.format(gr.elements.length / p.workPackages.length)}`}</strong></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </div>



  </div>);
}

function ISO2Local(date: string) {
  return DateTime.fromISO(date).toLocaleString()
}
