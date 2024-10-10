import * as React from 'react'
import { TypeContext, TextAreaLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, EntityControlMessage, JavascriptMessage, Lite, is, toLite } from '@framework/Signum.Entities'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { IProjectScope, PSCMessage, PSCMoveModel, PSCMoveTo } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, Type } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, isReadOnly, renderBorderedText, renderFocusableItem, renderControlWithHelp, createRGB, handleDelete } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, classes, softCast } from '../../../../Framework/Signum/React/Globals'
import { Color } from '../../../../Framework/Signum/React/Basics/Color'

export type DraggedPosition = "Top" | "Bottom";
export type DraggedError = "Error" | "Ok";

interface DraggedOverInfo {
  node: IProjectScope;
  position: DraggedPosition;
  error: DraggedError
}

interface PSCTreeHandle {
  draggedOver: DraggedOverInfo | undefined;
  draggedNode: IProjectScope | undefined;
  setDraggedNode(node: IProjectScope | undefined): void;
  setDraggedOver(node: DraggedOverInfo | undefined): void;
}

export interface PSCColumnRenderer<T extends IProjectScope> {
  node: T,
  editMode: boolean | undefined,
  ctx: TypeContext<T>,
  forceUpdate: () => void,
  connections: PSCClient.PSCConnection[],
  typeHelp: TypeHelpEntity | undefined,
  clickedItem: string | null,
  setClickedItem: (a: string) => void,
  parentProps: PSCEditorProps<T>;
}

interface PSCEditorProps<T extends IProjectScope> {
  type: Type<T>;
  nodes: T[];
  reloadNodes: () => void;
  project: Lite<ProjectEntity> | null;
  saveOperationKey: string;
  deleteOperationKey: string;
  moveOperationKey: string;
  extraButtons?: React.ReactElement[];
  hasWriteAccess: boolean;
  extraColumns: (params: PSCColumnRenderer<NoInfer<T>>) => React.ReactElement;
  rowExtraButtons?: (params: PSCColumnRenderer<NoInfer<T>>) => React.ReactElement[];
  isTree: boolean;
}

export default function PSCEditor<T extends IProjectScope>(p: PSCEditorProps<T>): string | React.JSX.Element {

  const forceUpdate = useForceUpdate();

  const [draggedNode, setDraggedNode] = React.useState<IProjectScope | undefined>(undefined);
  const [draggedOver, setDraggedOver] = React.useState<DraggedOverInfo | undefined>(undefined);

  const [expandedLevel, setExpandedLevel] = React.useState(1);

  const [focused, setFocused] = React.useState<IProjectScope | undefined>(undefined);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project?.id!.toString() ?? "Null";
  const hubKey = `${p.type.typeName}${projectId}`;

  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => p.reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(p.type.typeName), []);

  if (connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  const maxLevel = p.nodes.max(n => (n.routeId?.split('.').length ?? 1) -1);

  function handleFocus(node: Entity) {
    if (!p.hasWriteAccess)
      return;

    if (is(focused, node))
      return;

    if (focused) {
      var prevNode = p.nodes?.singleOrNull(n => is(n, focused));
      if (prevNode && !prevNode.isNew)
        handleSaveAndRemoveLock(prevNode);
    }
    setFocused(node as IProjectScope);
    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: T) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || GraphExplorer.hasChanges(cloned) && typeof saving != "object") {
      node.saving = Operations.API.executeEntity(cloned, p.saveOperationKey).then(g => {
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
        <div className="col-sm-3 d-flex">
          <button className="btn btn-sm btn-outline-secondary me-3" disabled={expandedLevel == maxLevel} onClick={e => {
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
        <div className="col-sm-5 d-flex justify-content-end">
          {p.extraButtons?.map((b, i) => <span key={i}>{b}</span>)}
        </div>
      </div>
      <div className='w-100 border' style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', display: 'inline-block' }}>
        <table className="table" style={{ tableLayout: 'fixed' }}>
          <tbody>
            {p.nodes?.filter(n => n.parent == null || n.isNew).map((g, index) =>
              <NodeWithChildren
                key={g.id ?? g.temporalId}
                parentProps={p}
                pscTreeHandle={{
                  draggedOver,
                  draggedNode,
                  setDraggedOver,
                  setDraggedNode
                }}
                hasWriteAccess={p.hasWriteAccess}
                node={g}
                level={1}
                expandedLevel={expandedLevel}
                onFocus={e => handleFocus(e)}
                onSaveAndRemoveLock={(e) => handleSaveAndRemoveLock(e)}
                connections={connections ?? []}
                typeHelp={typeHelp}
              />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodeWithChildren<T extends IProjectScope>(p: {
  parentProps: PSCEditorProps<T>,
  pscTreeHandle: PSCTreeHandle,
  hasWriteAccess: boolean,
  node: T,
  level: number,
  expandedLevel: number,
  onFocus: (n: T) => void,
  onSaveAndRemoveLock: (n: T, s?: T) => void,
  connections: PSCClient.PSCConnection[],
  typeHelp?: TypeHelpEntity
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const [focusing, setFocusing] = React.useState(false);

  const [clickedItem, setClickedItem] = React.useState<string | null>(null);
  const children = p.parentProps.nodes.filter(n => is(n.parent, node));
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

  function getOffset(pageY: number, rect: DOMRect): DraggedPosition {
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
    Operations.API.executeEntity(dragged, p.parentProps.moveOperationKey, model).then(g => p.parentProps.reloadNodes());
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
        onBlur={e => {
        
          if (e.relatedTarget == null ? !e.target.matches("input[type=file]")  :
            DomUtils.closest(e.target, "tr.form-control-sm") != DomUtils.closest(e.relatedTarget as HTMLElement, "tr.form-control-sm")) {
            debugger;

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
        >
          {!node.isNew && <a className='me-3' href="#" style={{ visibility: ctx.readOnly ? 'hidden' : undefined }} onClick={e => handleDelete(e, node, p.parentProps.deleteOperationKey, p.parentProps.reloadNodes, p.connections, p.parentProps.nodes)}>
            <FontAwesomeIcon icon="xmark-circle" color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {!node.isNew && <a href="#" style={{ visibility: !hasChild ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}
          {!ctx.value.modified && <div
            draggable={!node.isNew}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          ><FontAwesomeIcon icon="bars" title={EntityControlMessage.Move.niceToString()} color={Color.parse(levelColor).opositePole().toString()} /></div>}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          <div style={{ minHeight: 200 }}>
            {renderBorderedText(ctx.subCtx(c => c.id), () => null, node.routeId!)}
            {!node.isNew && isLockedByUser(node, p.connections) && <div className='d-flex flex-column my-1' >
              {p.parentProps.isTree && <button className='btn btn-sm btn-outline-secondary mb-1' title={PSCMessage.AddChild.niceToString()} onClick={e => {
                e.preventDefault();
                p.onSaveAndRemoveLock(node);
                var child = p.parentProps.type.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) } as any);
                Operations.API.executeEntity(child, p.parentProps.saveOperationKey).then(g => p.parentProps.reloadNodes());
                ;
              }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>}
              <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
                e.preventDefault();
                p.onSaveAndRemoveLock(node);
                var sibling = p.parentProps.type.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) } as any);
                Operations.API.executeEntity(sibling, p.parentProps.saveOperationKey).then(g => p.parentProps.reloadNodes());
              }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
              {p.parentProps.rowExtraButtons?.(softCast<PSCColumnRenderer<T>>({
                node: node,
                editMode: editMode,
                ctx: ctx,
                forceUpdate: forceUpdate,
                connections: p.connections,
                typeHelp: p.typeHelp,
                clickedItem: clickedItem,
                setClickedItem: setClickedItem,
                parentProps: p.parentProps
              })).map((btn, i) => <div key={i}>{btn}</div>)}
            </div>}
            {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
          </div>
        </td>
        {p.parentProps.extraColumns(softCast<PSCColumnRenderer<T>>({
          node: node,
          editMode: editMode,
          ctx: ctx,
          forceUpdate: forceUpdate,
          connections: p.connections,
          typeHelp: p.typeHelp,
          clickedItem: clickedItem,
          setClickedItem: setClickedItem,
          parentProps: p.parentProps
        }))}
      </tr>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren
        key={n.id}
        parentProps={p.parentProps}
        pscTreeHandle={p.pscTreeHandle}
        hasWriteAccess={p.hasWriteAccess}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onSaveAndRemoveLock={p.onSaveAndRemoveLock}
        onFocus={e => p.onFocus(e)}
        connections={p.connections}
        typeHelp={p.typeHelp}
      />)}
    </>
  );
}
