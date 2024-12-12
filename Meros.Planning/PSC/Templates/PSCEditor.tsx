import * as React from 'react'
import { TypeContext, TextAreaLine, AutoLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, EntityControlMessage, JavascriptMessage, Lite, is, toLite } from '@framework/Signum.Entities'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { IProjectScope, ProjectGoalEntity, PSCMessage, PSCMoveModel, PSCMoveTo } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, Type } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, renderBorderedText, createRGB, handleDelete, errorMsg, isReadOnly } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, classes, softCast } from '../../../../Framework/Signum/React/Globals'
import './PSCEditor.css'

type DraggedPosition = "Top" | "Bottom";
type DraggedError = "Error" | "Ok";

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
  detailView?: (node: T) => React.ReactElement;
  isTree: boolean;
}

export default function PSCEditor<T extends IProjectScope>(p: PSCEditorProps<T>): string | React.JSX.Element {

  const forceUpdate = useForceUpdate();

  const [draggedNode, setDraggedNode] = React.useState<IProjectScope | undefined>(undefined);
  const [draggedOver, setDraggedOver] = React.useState<DraggedOverInfo | undefined>(undefined);

  const [expandedLevel, setExpandedLevel] = React.useState(1);
  const [hideDetail, setHideDetail] = React.useState(false);

  const [focused, setFocused] = React.useState<IProjectScope | undefined>(undefined);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project?.id!.toString() ?? "Null";
  const hubKey = `${p.type.typeName}${projectId}`;

  const signalRConnection = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => signalRConnection && signalRConnection.state == HubConnectionState.Connected ?
    signalRConnection?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [signalRConnection?.state, hubKey], { avoidReset: true });

  useSignalRGroup(signalRConnection, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(signalRConnection, "ReloadNodes", () => p.reloadNodes(), []);

  useSignalRCallback(signalRConnection, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(p.type.typeName), []);

  if (connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  const maxLevel = p.nodes.max(n => (n.routeId?.split('.').length ?? 1) - 1);

  function handleFocus(node: Entity) {
    if (!p.hasWriteAccess)
      return;

    var readOnly = isReadOnly(node, connections ?? []);
    var lockedByMe = isLockedByUser(node, connections ?? []);

    if (is(focused, node) && (lockedByMe || readOnly))
      return;

    if (focused) {
      var prevNode = p.nodes?.singleOrNull(n => is(n, focused));
      if (prevNode && !prevNode.isNew)
        handleSaveAndRemoveLock(prevNode);
    }
    setFocused(node as IProjectScope);
    if (!node.isNew && !readOnly)
      signalRConnection?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: T) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || GraphExplorer.hasChanges(cloned) && typeof saving != "object") {
      node.saving = Operations.API.executeEntity(cloned, p.saveOperationKey).then(g => {
        node.saving = "saved"
        forceUpdate();
        if (lite.id)
          signalRConnection?.send("RemoveLock", hubKey, lite);
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    } else {
      signalRConnection?.send("RemoveLock", hubKey, lite);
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
      <div className='d-flex'>
        <div className='border' style={{ flexGrow: 1, maxHeight: '88vh', overflow: 'auto', display: 'inline-block' }}>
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
        </div>
        <div className='ms-1 border' style={{ width: hideDetail ? 50 : '50%' }}>
          <div className='d-flex justify-content-end'>
            <button className='btn btn-sm border-0' title={hideDetail ? PSCMessage.ShowDetail.niceToString() : PSCMessage.HideDetail.niceToString()}
              onClick={e => {
                e.preventDefault();
                setHideDetail(a => !a);
              }}>
              <FontAwesomeIcon icon={hideDetail ? 'arrow-left-long-to-line' : 'arrow-right-long-to-line'} />
            </button>
          </div>
          <div className='psc-detail'
            onFocus={e => console.log('focus detail', e)}
            onBlur={e => console.log('blur detail', e)}
          >
            {!hideDetail && focused && p.detailView?.(focused as T)}
          </div>
        </div>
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
  const children = p.parentProps.nodes.filter(n => is(n.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || node.isNew);

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'Basic', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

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
    <div key={node.id}>
      <div className='d-flex'>
        <a href="#" style={{ marginLeft: (p.level - 1) * 30, marginRight: 5, marginTop: 27, visibility: node.isNew || !hasChild ? 'hidden' : undefined }} onClick={e => {
          e.preventDefault();
          setExpanded(a => !a);
        }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} /></a>
        <div className={classes('d-flex pscrow', editMode ? 'editing' : ctx.readOnly ? 'locked' : undefined)}
          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onBlur={e => {
            console.log('blur pscrow', e);
            p.onSaveAndRemoveLock(ctx.value);

            if (e.relatedTarget == null ? !e.target.matches("input[type=file]") :
              DomUtils.closest(e.target, "div.pscrow") != DomUtils.closest(e.relatedTarget as HTMLElement, "div.pscrow")) {

            }
          }}

          onClick={e => {
            p.onFocus(ctx.value);
          }}

          onFocus={e => {
            console.log('focus pscrow', e);
            var tr = DomUtils.closest(e.target, "div.pscrow")!;
            p.onFocus(ctx.value);

            if (e.relatedTarget == null || tr != DomUtils.closest(e.relatedTarget as HTMLElement, "div.pscrow")) {
            }
          }}
          style={{
            borderColor: node.isNew || !node.modified || !ctx.readOnly ? undefined : ctx.value.error ? 'red' : node.modified ? 'orange' : 'lightblue',
            borderWidth: node.isNew || !node.modified || !ctx.readOnly ? undefined : '2px',
            flexGrow: 1,
            position: 'relative', ...draggingStyle()
          }}
        >
          {focusedUsers.length > 0 && <div style={{ position: 'absolute', top: -5, right: 65 }}><div className='d-flex'>
            {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>
          </div>}

          <div className='d-flex' style={{ flexGrow: 1, backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            <div className='mx-1'>
              {renderBorderedText(ctx.subCtx(c => c.id), () => null, node.routeId!, { minWidth: 70 })}
            </div>
            <div style={{ flexGrow: 1, backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              <AutoLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} formGroupHtmlAttributes={{ style: { flexGrow: 1, marginRight: 5 } }}
                helpText={errorMsg(node, ctx.memberInfo(n => n.title))}
              />
            </div>
          </div>
          <div style={{ marginTop: 27 }}>
            {!ctx.value.isNew && <div className='d-flex row-actions'>
              <div style={{ opacity: ctx.value.modified ? 0.2 : 1 }}>
                <div
                  draggable={!node.isNew}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  style={{ cursor: 'move' }}
                ><FontAwesomeIcon icon="arrows-up-down-left-right" title={EntityControlMessage.Move.niceToString()} /></div>
              </div>
              {p.parentProps.isTree && <div className='ms-1 text-center'>
                <a href='#' className='' title={PSCMessage.AddChild.niceToString()} onClick={e => {
                  e.preventDefault();
                  p.onSaveAndRemoveLock(node);
                  var child = p.parentProps.type.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) } as any);
                  Operations.API.executeEntity(child, p.parentProps.saveOperationKey).then(g => p.parentProps.reloadNodes());
                  ;
                }}><FontAwesomeIcon icon={"diagram-subtask"} />
                </a>
              </div>}
              <div className='ms-1 text-center'>
                <a href='#' className='' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
                  e.preventDefault();
                  p.onSaveAndRemoveLock(node);
                  var sibling = p.parentProps.type.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) } as any);
                  Operations.API.executeEntity(sibling, p.parentProps.saveOperationKey).then(g => p.parentProps.reloadNodes());
                }}><FontAwesomeIcon icon={"diagram-next"} />
                </a>
              </div>
              <div className='mx-1 text-center'>
                <a href='#' className='' title={EntityControlMessage.Remove.niceToString()}
                  onClick={e => handleDelete(e, node, p.parentProps.deleteOperationKey, p.parentProps.reloadNodes, p.connections, p.parentProps.nodes)}>
                  <FontAwesomeIcon icon={"trash-can"} />
                </a>
              </div>
            </div>}
          </div>
        </div>
      </div>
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
    </div>
  );
}
