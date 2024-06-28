import * as React from 'react'
import { TypeContext, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { IProjectScope, PSCMessage, PSCMoveModel, PSCMoveTo, ProjectDeliverableEntity, ProjectDeliverableOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, isReadOnly, BorderedText, FocusableItem, ControlWithHelp, BorderedHtml, createRGB, handleDelete } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, classes } from '../../../../Framework/Signum/React/Globals'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { PSCModal } from './PSCModal'
import ProjectDeliverablesChart from './ProjectDeliverablesChart'
import { Color } from '../../../../Framework/Signum/React/Basics/Color'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import { DragDropContext, Draggable, Droppable, DroppableProvided, DropResult, DroppableStateSnapshot, DraggableProvided, DraggableStateSnapshot, ResponderProvided } from 'react-beautiful-dnd';

export type DraggedPosition = "Top" | "Bottom";
export type DraggedError = "Error" | "Ok";

interface DraggedOverInfo {
  node: ProjectDeliverableEntity;
  position: DraggedPosition;
  error: DraggedError
}

interface PSCTreeHandle {
  draggedOver: DraggedOverInfo | undefined;
  draggedNode: ProjectDeliverableEntity | undefined;
  setDraggedNode(node: ProjectDeliverableEntity | undefined): void;
  setDraggedOver(node: DraggedOverInfo | undefined): void;
}

export default function ProjectDeliverables(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }) {

  const forceUpdate = useForceUpdate();

  const [draggedNode, setDraggedNode] = React.useState<ProjectDeliverableEntity | undefined>(undefined);
  const [draggedOver, setDraggedOver] = React.useState<DraggedOverInfo | undefined>(undefined);

  const [expandedLevel, setExpandedLevel] = React.useState(1);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectDeliverableEntity.typeName}${projectId}`;
  var hasWriteAccess = React.useMemo(() => ProjectDeliverableEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);



  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectDeliverableEntity[]) => Finder.fetchEntities({
    queryName: ProjectDeliverableEntity,
    filterOptions: [
      { token: ProjectDeliverableEntity.token(p => p.entity.project), value: p.project },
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
        newItem.owner = oldItem.owner;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewDeliverable = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newDeliverable = prevNewDeliverable && prevNewDeliverable.saving != 'saved' ? prevNewDeliverable : ProjectDeliverableEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newDeliverable);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectDeliverableEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: Entity) {
    if (!hasWriteAccess)
      return;

    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProjectDeliverableEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectDeliverableOperation.Save).then(g => {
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
        <div className="col-sm-6 d-flex">
          <CollaboratedUsers connections={connections} />
        </div>
        <div className="col-sm-2 d-flex justify-content-end">
          <button className="btn btn-sm btn-outline-secondary " onClick={e => {
            e.preventDefault();
            PSCModal.show(ProjectDeliverableEntity.nicePluralName(), ref => <ProjectDeliverablesChart project={p.project} innerRef={ref} />)
          }}><FontAwesomeIcon icon='chart-gantt' className='me-1' />{PSCMessage.Chart.niceToString()}</button>
        </div>
      </div>
      <div className='w-100 border' style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', display: 'inline-block' }}>
        <table className="table">
          <tbody>
            {nodes?.filter(n => n.parent == null || n.isNew).map((g, index) =>
              <NodeWithChildren key={g.id ?? g.temporalId}
                pscTreeHandle={{
                  draggedOver,
                  draggedNode,
                  setDraggedOver,
                  setDraggedNode
                }}
                hasWriteAccess={hasWriteAccess}
                node={g}
                level={1}
                expandedLevel={expandedLevel}
                onRefresh={reloadNodes}
                onFocus={e => handleFocus(e)}
                onSaveAndRemoveLock={(e) => handleSaveAndRemoveLock(e)}
                connections={connections ?? []}
                nodes={nodes}
                typeHelp={typeHelp}
              />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodeWithChildren(p: {
  pscTreeHandle: PSCTreeHandle,
  hasWriteAccess: boolean,
  node: ProjectDeliverableEntity,
  level: number,
  expandedLevel: number,
  onRefresh: () => void,
  onFocus: (n: ProjectDeliverableEntity) => void,
  onSaveAndRemoveLock: (n: ProjectDeliverableEntity, s?: ProjectDeliverableEntity) => void,
  connections: PSCClient.PSCConnection[],
  nodes: ProjectDeliverableEntity[],
  typeHelp?: TypeHelpEntity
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

  function handleDragStart(e: React.DragEvent<any>) {
    e.dataTransfer.setData('text', "start"); //cannot be empty string
    e.dataTransfer.effectAllowed = "move";
    p.pscTreeHandle.setDraggedNode(p.node);
  }

  function handleDragOver(e: React.DragEvent<any>) {
    e.preventDefault();
    const de = e.nativeEvent as DragEvent;
    const span = e.currentTarget as HTMLElement;
    const newPosition = getOffset(de.pageY, span.getBoundingClientRect());
    const newError = getError(newPosition);
    if (de.dataTransfer)
      de.dataTransfer.dropEffect = newError == "Error" ? "none" : "move";

    const tree = p.pscTreeHandle;

    if (tree.draggedOver == null ||
      !is(tree.draggedOver.node, p.node) ||
      tree.draggedOver.position != newPosition ||
      tree.draggedOver.error != newError) {

      p.pscTreeHandle.setDraggedOver({
        node: p.node,
        position: newPosition,
        error: newError
      });
    }
  }

  function getOffset(pageY: number, rect: ClientRect): DraggedPosition {
    var margin = Math.min(50, rect.height / 2);

    const height = rect.height;
    const offsetY = pageY - rect.top;

    if (offsetY < margin)
      return "Top";
    return "Bottom";
  }

  function getError(position: DraggedPosition): DraggedError {
    var dragging = p.pscTreeHandle.draggedNode;
    var over = p.pscTreeHandle.draggedOver?.node;

    if (is(dragging, over))
      return 'Error';

    if (over?.isNew && position == 'Bottom')
      return 'Error';

    if (dragging && over && !over.isNew && over.routeId!.startsWith(dragging.routeId!))
      return 'Error';

    return "Ok";
  }

  function handleDragEnd(e: React.DragEvent<any>) {
    p.pscTreeHandle.setDraggedOver(undefined);
    p.pscTreeHandle.setDraggedNode(undefined);
  }

  function handleDrop(e: React.DragEvent<any>) {
    const dragged = p.pscTreeHandle.draggedNode!;
    const over = p.pscTreeHandle.draggedOver!;

    p.pscTreeHandle.setDraggedOver(undefined);
    p.pscTreeHandle.setDraggedNode(undefined);

    if (over.error == "Error")
      return;

    var model = PSCMoveModel.New({ sibling: toLite(over.node, over.node.isNew), moveTo: over.position == 'Top' ? PSCMoveTo.value('Before') : PSCMoveTo.value('After') });
    Operations.API.executeEntity(dragged, ProjectDeliverableOperation.Move, model).then(g => p.onRefresh());
  }

  function draggingStyle(): React.CSSProperties | undefined {
    var over = p.pscTreeHandle.draggedOver;
    if (!over || !is(over.node, p.node))
      return;

    var borderStyle = `8px solid ${over.error == 'Error' ? 'red' : 'lightgray'}`;

    return over.position == 'Top' ? { borderTop: borderStyle } : { borderBottom: borderStyle };
  }

  return (
    <>
      <tr key={node.id} className={classes('form-control-sm')} 
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        draggable={!p.node.isNew}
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
        style={!node.isNew && node.modified ? { borderColor: ctx.value.error ? 'red' : 'orange', borderWidth: '2px', ...draggingStyle() } : { ...draggingStyle() }}
      >
        <td
          style={{ width: '4%', backgroundColor: levelColor }}
          draggable={!node.isNew}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {!node.isNew && <a className='me-3' href="#" style={{ visibility: ctx.readOnly ? 'hidden' : undefined }} onClick={e => handleDelete(e, node, ProjectDeliverableOperation.Delete.key, p.onRefresh, p.connections, p.nodes)}>
            <FontAwesomeIcon icon="xmark-circle" color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {!node.isNew && <a href="#" style={{ visibility: !hasChild ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}         
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {BorderedText(ctx.subCtx(c => c.routeId))}
          {!node.isNew && isLockedByUser(node, p.connections) && <div className='d-flex flex-column my-1'>
            <button className='btn btn-sm btn-outline-secondary mb-1' title={PSCMessage.AddChild.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var child = ProjectDeliverableEntity.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) });
              Operations.API.executeEntity(child, ProjectDeliverableOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>
            <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var sibling = ProjectDeliverableEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) });
              Operations.API.executeEntity(sibling, ProjectDeliverableOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
          </div>}
          {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
        </td>
        <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == clickedItem) : BorderedText(ctx.subCtx(g => g.title), setClickedItem, undefined, { minHeight: 50 })}
        </td>
        <td style={{ width: '10%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)}
            onChange={forceUpdate}
            itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
            findOptions={{
              queryName: ProjectDeliverableEntity,
              orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [
                { token: ProjectDeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                { token: ProjectDeliverableEntity.token(g => g.project), value: node.project, frozen: true },
                { token: ProjectDeliverableEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
              ]
            }} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.owner), <ProjectMemberLine ctx={ctx.subCtx(g => g.owner)} project={node.project} onChange={forceUpdate} />, p.connections, p.typeHelp)}
        </td>
        <td style={{ width: '29%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={forceUpdate}
            initiallyFocused={ctx.subCtx(g => g.description).niceName() == clickedItem}
            small
            toolbarButtons={() => <div />}
            spellCheck
          />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == clickedItem) : BorderedHtml(ctx.subCtx(g => g.description), setClickedItem, { minHeight: 50 })}
        </td>
        <td style={{ width: '20%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.otherInformation), <HtmlEditorLine ctx={ctx.subCtx(g => g.otherInformation)} onBlur={forceUpdate}
            initiallyFocused={ctx.subCtx(g => g.otherInformation).niceName() == clickedItem}
            small
            toolbarButtons={() => <div />}
            spellCheck
          />, p.connections, p.typeHelp), ctx.subCtx(g => g.otherInformation).niceName() == clickedItem) : BorderedHtml(ctx.subCtx(g => g.otherInformation), setClickedItem, { minHeight: 50 })}
        </td>
      </tr>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren key={n.id}
        pscTreeHandle={p.pscTreeHandle}
        hasWriteAccess={p.hasWriteAccess}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onSaveAndRemoveLock={p.onSaveAndRemoveLock}
        onRefresh={p.onRefresh}
        onFocus={e => p.onFocus(e)}
        connections={p.connections}
        nodes={p.nodes}
        typeHelp={p.typeHelp}
      />)}
    </>
  );
}
