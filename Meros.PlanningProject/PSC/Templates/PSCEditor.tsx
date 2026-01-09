import * as React from 'react'
import { useBlocker } from "react-router-dom"
import { TypeContext, AutoLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { EntityControlMessage, JavascriptMessage, Lite, is, liteKey, toLite, toLiteFat } from '@framework/Signum.Entities'
import { Operations } from '@framework/Operations'
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { IProjectScope, PSCMessage, PSCMoveModel, PSCMoveTo } from '../Meros.PlanningProject.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, newLite, Type } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, handleDelete, errorMsg, isReadOnly } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { ValidationError, WebApiHttpError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, classes } from '../../../../Framework/Signum/React/Globals'
import './PSCEditor.css'
import { KeyNames } from '../../../../Framework/Signum/React/Components'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { ValidationErrors } from '../../../../Framework/Signum/React/Frames/ValidationErrors'
import { LinkButton } from '../../../../Framework/Signum/React/Basics/LinkButton'
import ErrorModal from '../../../../Framework/Signum/React/Modals/ErrorModal'
import { Constructor } from '../../../../Framework/Signum/React/Constructor'

type DraggedPosition = "Top" | "Bottom";
type DraggedError = "Error" | "Ok";

export interface NodeInfo<T extends IProjectScope> {
  node: T;
  source?: NodeInfo<T>;
  newMode?: "sibling" | "child";
}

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

interface PSCEditorProps<T extends IProjectScope> {
  type: Type<T>;
  nodes: NodeInfo<T>[];
  reloadNodes: () => void;
  domain: Lite<IDomainEntity> | null;
  saveOperationKey: string;
  deleteOperationKey: string;
  moveOperationKey: string;
  createSiblingOperationKey: string;
  extraButtons?: React.ReactElement[];
  hasWriteAccess: boolean;
  detailView?: (ctx: TypeContext<T>) => React.ReactElement | null;
}

export default function PSCEditor<T extends IProjectScope>(p: PSCEditorProps<T>): string | React.JSX.Element {

  const forceUpdate = useForceUpdate();

  const [draggedNode, setDraggedNode] = React.useState<IProjectScope | undefined>(undefined);
  const [draggedOver, setDraggedOver] = React.useState<DraggedOverInfo | undefined>(undefined);

  const [expandedLevel, setExpandedLevel] = React.useState(1);
  const [hideDetail, setHideDetail] = React.useState(false);

  const [mouseIsInDetail, setMouseIsInDetail] = React.useState(false);
  const detailDiv = React.useRef<HTMLDivElement>(null);
  const validationErrors = React.useRef<React.Component>(null);

  const [focused, setFocused] = React.useState<Lite<IProjectScope> | undefined>(undefined);

  var newNode = p.nodes?.single(n => n.node.isNew && n.newMode == null).node;
  React.useEffect(() => {
    if (focused && focused.id == null)
      setFocused(toLiteFat(newNode));
  }, [newNode.temporalId]);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = `${p.type.typeName}${(p.domain ? liteKey(p.domain) : "Null")}`;

  const signalRConnection = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => signalRConnection && signalRConnection.state == HubConnectionState.Connected ?
    signalRConnection?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [signalRConnection?.state, hubKey], { avoidReset: true });

  useBeforeUnload(p.nodes.some(a => nodeHasChanges(a.node)));
  useLooseChanges(p.nodes.some(a => nodeHasChanges(a.node)));

  useSignalRGroup(signalRConnection, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(signalRConnection, "ReloadNodes", () => {
    p.reloadNodes();
  }, []);

  useSignalRCallback(signalRConnection, "UsersChanged", () => reloadConnections(), []);

  if (connections === undefined)
    return JavascriptMessage.loading.niceToString();

  const maxLevel = p.nodes.max(n => (n.node.routeId?.split('.').length ?? 1) - 1) ?? 0;

  function handleFocus(node: T) {

    if (!p.hasWriteAccess)
      return;

    var readOnly = isReadOnly(node, connections ?? []);
    var lockedByMe = isLockedByUser(node, connections ?? []);

    if (is(focusedNode, node) && (lockedByMe || readOnly))
      return;

    if (focusedNode && !is(focusedNode, node)) {
      var nodeInfo = p.nodes?.singleOrNull(n => is(n.node, focused));
      if (nodeInfo) {
        if (nodeInfo.newMode != null && nodeInfo.node.title == null) {
          p.nodes.remove(nodeInfo);
        }
        else {
          handleSaveAndRemoveLock(nodeInfo);
        }
      }
    }

    setFocused(toLite(node as IProjectScope, node.isNew));

    if (!(node.isNew || readOnly)) {
      signalRConnection?.send("AddLock", hubKey, toLite(node));
    }
  }

  function handleSaveAndRemoveLock(ni: NodeInfo<T>) {
    var node = ni.node;
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;

    if (typeof saving == "object")
      return;

    if (node.isNew || GraphExplorer.hasChanges(cloned)) {
      node.saving = Operations.API.executeEntity(cloned, ni.newMode == 'sibling' ? p.createSiblingOperationKey : p.saveOperationKey,
        ni.newMode == 'sibling' ? toLite(ni.source!.node, ni.source!.node.isNew) : null).then(g => {
          p.nodes.filter(n => n.source && is(n.source.node, node)).forEach(n => n.source!.node = g.entity as T);
          node.saving = "saved";
          forceUpdate();
          if (lite.id) {
            signalRConnection?.send("RemoveLock", hubKey, lite);
          }
        }, error => {
          if (error instanceof ValidationError) {
            GraphExplorer.setModelState(node, error.modelState, "");
          }
          else {
            ErrorModal.showErrorModal(error);
          }

          node.saving = "error";
          forceUpdate();
        });
    } else {
      if (node.modified)
        node.modified = false;
      signalRConnection?.send("RemoveLock", hubKey, lite);
    }
  }

  var focusedNode = p.nodes?.singleOrNull(n => is(n.node, focused))?.node;
  var ctx = focusedNode ? TypeContext.root(focusedNode as T).subCtx({ formGroupStyle: 'Basic', readOnly: isReadOnly(focusedNode, connections) }) : null;

  return (
    <div>
      <div className="row mb-1">
        <div className="col-sm-3 d-flex">
          <button type="button" className="btn btn-sm btn-outline-secondary me-3" aria-disabled={expandedLevel >= maxLevel} disabled={expandedLevel >= maxLevel} onClick={e => {
            e.preventDefault();
            setExpandedLevel(a => a + 1);
          }}>{PSCMessage.ExpandLevel0.niceToString(expandedLevel)}</button>
          <button type="button" className="btn btn-sm btn-outline-secondary me-3" aria-disabled={expandedLevel == 1} disabled={expandedLevel == 1} onClick={e => {
            e.preventDefault();
            setExpandedLevel(a => a - 1);
          }}>{PSCMessage.CollapseLevel0.niceToString(expandedLevel)}</button>
        </div>
        <div className="col-sm-9 d-flex justify-content-end">
          <CollaboratedUsers connections={connections} />
          {p.extraButtons?.map((b, i) => <span key={i}>{b}</span>)}
          {p.domain && <button type="button" className='btn btn-sm btn-outline-secondary ms-2' onClick={e => {
            e.preventDefault();
            PSCClient.API.exportPSCToExcel(p.domain!, p.type);
          }}>{PSCMessage.ExportToExcel.niceToString()}</button>}
        </div>
      </div>
      <div className='d-flex'>
        <div className='border' style={{ flexGrow: 1, maxHeight: '88vh', overflowY: 'auto', overflowX: 'hidden', display: 'inline-block' }}>
          {p.nodes?.filter(n => n.node.parent == null).map((g, index) =>
            <NodeWithChildren
              key={g.node.id ?? g.node.temporalId}
              parentProps={p}
              pscTreeHandle={{
                draggedOver,
                draggedNode,
                setDraggedOver,
                setDraggedNode
              }}
              hasWriteAccess={p.hasWriteAccess}
              node={g.node}
              focusedNode={focused}
              level={1}
              expandedLevel={expandedLevel}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={(e) => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              mouseIsInDetail={mouseIsInDetail}
            />
          )}
        </div>
        <div className='ms-1 border' style={{ width: hideDetail ? 50 : '50%', maxHeight: '88vh', overflowY: 'auto', overflowX: 'hidden' }}>
          <div className='d-flex justify-content-end'>
            <button type="button" className='btn btn-sm border-0' title={hideDetail ? PSCMessage.ShowDetail.niceToString() : PSCMessage.HideDetail.niceToString()}
              onClick={e => {
                e.preventDefault();
                setHideDetail(a => !a);
              }}>
              <FontAwesomeIcon aria-hidden={true} icon={hideDetail ? 'arrow-left-long-to-line' : 'arrow-right-long-to-line'} />
            </button>
          </div>
          {ctx && <ValidationErrors ref={validationErrors} entity={ctx.value} prefix="pscEditor" />}
          {!hideDetail && focusedNode?.modified && <div className='alert alert-warning'>{PSCMessage.SelectAnotherRowToSaveTheChanges.niceToString()}</div>}
          <div className='psc-detail' ref={detailDiv}
            tabIndex={0}
            onMouseDown={e => setMouseIsInDetail(Boolean(detailDiv.current?.contains(e.target as Node)))}
            onMouseLeave={(e => setMouseIsInDetail(false))}
            onBlur={e => {
              var detail = DomUtils.closest(e.relatedTarget as HTMLElement, "div.psc-detail");
              var pscRow = DomUtils.closest(e.relatedTarget as HTMLElement, "div.pscrow");
              var isModal = DomUtils.closest(e.relatedTarget as HTMLElement, ".modal");
              if (focusedNode && !detail && !isModal && !mouseIsInDetail && (e.relatedTarget == null || (pscRow == null || pscRow.dataset.pscId != focusedNode.id))) {
                if (focusedNode) {
                  handleSaveAndRemoveLock(p.nodes?.single(n => is(n.node, focused)));
                }
              }
            }}

            onClick={e => {
              if (focusedNode)
                handleFocus(focusedNode);
            }}

            onFocus={e => {
              if (focusedNode)
                handleFocus(focusedNode);
            }}

            onKeyDown={key => {
            //  if (focusedNode && key.ctrlKey && key.key == KeyNames.enter) {
            //    key.preventDefault();
            //    key.stopPropagation();
            //    handleSaveAndRemoveLock(p.nodes?.single(n => is(n.node, focused)));
            //    var sibling = p.type.New({ project: focusedNode.project, parent: focusedNode.parent, title: PSCMessage.SiblingOf0.niceToString(focusedNode.routeId) } as any);
            //    Operations.API.executeEntity(sibling, p.createSiblingOperationKey, toLite(focusedNode)).then(g => {
            //      p.reloadNodes();
            //      handleFocus(g.entity);
            //    });
            //  }
            }}
          >
            {!hideDetail && ctx && p.detailView?.(ctx)}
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
  focusedNode?: Lite<IProjectScope>,
  level: number,
  expandedLevel: number,
  onFocus: (n: T) => void,
  onSaveAndRemoveLock: (n: NodeInfo<T>) => void,
  connections: PSCClient.PSCConnection[],
  mouseIsInDetail: boolean
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const children = p.parentProps.nodes.filter(n => is(n.node.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || node.isNew);

  const [isClickInside, setIsClickInside] = React.useState(false);
  const rowDiv = React.useRef<HTMLDivElement>(null);

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

  var nodes = p.parentProps.nodes;
  var nodeInfo = nodes.single(n => is(n.node, node));
  var index = nodes.indexOf(nodeInfo);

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
    Operations.API.executeLite(toLite(dragged), p.parentProps.moveOperationKey, model).then(g => p.parentProps.reloadNodes());
  }

  function draggingStyle(): React.CSSProperties | undefined {
    var over = p.pscTreeHandle.draggedOver;
    if (!over || !is(over.node, p.node))
      return;

    var borderStyle = `8px solid ${over.error == 'Error' ? 'red' : 'lightgray'}`;

    return over.position == 'Top' ? { borderTop: borderStyle } : { borderBottom: borderStyle };
  }

  return (
    <div>
      <div className='d-flex align-items-center'>
        <LinkButton
          title={isExpanded ? PSCMessage.Collapse.niceToString() : PSCMessage.Expand.niceToString()}
          style={{ marginLeft: (p.level - 1) * 30, marginRight: 5, visibility: node.isNew || !hasChild ? 'hidden' : undefined }}
          onClick={e => {
          setExpanded(a => !a);
          }}><FontAwesomeIcon aria-hidden={true} icon={isExpanded ? "chevron-down" : "chevron-right"} /></LinkButton>

        <div ref={rowDiv} className={classes('d-flex pscrow', editMode ? 'editing' : undefined)}
          tabIndex={0}
          style={{
            flexGrow: 1,
            position: 'relative',
            alignItems: 'center',
            backgroundColor: !node.isNew && editMode ? '#add8e666' : undefined,
            ...draggingStyle()
          }}

          {...{ 'data-psc-id': node.id }}

          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDrop={handleDrop}

          onMouseDown={e => setIsClickInside(Boolean(rowDiv.current?.contains(e.target as Node)))}
          onMouseLeave={(e => setIsClickInside(false))}

          onBlur={e => {
            var detail = DomUtils.closest(e.relatedTarget as HTMLElement, "div.psc-detail");
            var targetRow = DomUtils.closest(e.relatedTarget as HTMLElement, "div.pscrow");

            if (!detail && !p.mouseIsInDetail && !isClickInside && (targetRow == null || targetRow.dataset.pscId != node.id)) {
              p.onSaveAndRemoveLock(nodeInfo);
            }
          }}

          onClick={e => {
            p.onFocus(ctx.value);
          }}

          onFocus={e => {
            p.onFocus(ctx.value);
          }}
        >
          {focusedUsers.length > 0 && <div style={{ position: 'absolute', top: -14, right: ctx.readOnly ? 68 : - 13 }}>
            <div className='d-flex align-items-center'>
              {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)}
            </div>
          </div>}

          <div className='d-flex me-1' style={{
            padding: !(ctx.readOnly || ctx.value.error || node.modified || editMode) ? 10 : 8,
            boxSizing: 'border-box',
            backgroundColor: ctx.readOnly ? '#bfbfbf66' : undefined,
            cursor: ctx.readOnly ? 'not-allowed' : undefined,
            flexGrow: 1,
          }} >
            <div className='mx-1' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, minWidth: 70 }} >
              {node.routeId!}
            </div >
            <div style={{ flexGrow: 1, marginRight: 5 }}>
              <AutoFocus disabled={!is(node, p.focusedNode)}>
                <AutoLine ctx={ctx.subCtx(g => g.title)} 
                  valueHtmlAttributes={{
                    style: {
                      cursor: ctx.readOnly ? 'not-allowed' : undefined,
                      border: node.saving == 'error' ? '1px solid red' : undefined,
                    },
                    onKeyDown: async key => {
                      if (key.key == KeyNames.esc && nodeInfo.newMode != null) {
                        key.preventDefault();
                        key.stopPropagation();
                        var sn = nodes.single(n => is(n.node, nodeInfo.source!.node));
                        nodes.remove(nodeInfo);
                        p.onFocus(sn.node);
                      }
                      else if (key.ctrlKey && key.key == KeyNames.enter) {
                        key.preventDefault();
                        key.stopPropagation();
                        if (node.isNew && nodeInfo.newMode == null) {
                          p.onSaveAndRemoveLock(nodeInfo);
                        }
                        else if (!node.isNew || nodeInfo.source != null) {
                          var newSibling = await Constructor.construct<T>(p.parentProps.type, { domain: node.domain, parent: node.parent } as T);
                          if (!newSibling)
                            throw "Error in new siblings";
                          nodes.insertAt(index + 1, { node: newSibling, source: nodeInfo, newMode: 'sibling' });
                          p.onFocus(newSibling);
                        }
                      }
                    }
                  }}
                />
              </AutoFocus>
              <span>{errorMsg(node, ctx.memberInfo(n => n.title))}</span>
            </div>
          </div>
          <div>
            {!ctx.value.isNew && <div className='d-flex row-actions' style={{ visibility: ctx.readOnly ? 'hidden' : undefined }}>
              <div style={{ opacity: ctx.value.modified ? 0.2 : 1 }}>
                <div
                  draggable={!node.isNew}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  style={{ cursor: 'move' }}
                ><FontAwesomeIcon icon="arrows-up-down-left-right" title={EntityControlMessage.Move.niceToString()} /></div>
              </div>
              <div className='ms-1 text-center'>
                <LinkButton className='' title={PSCMessage.AddChild.niceToString()} onClick={async e => {
                  e.preventDefault();
                  if (!expanded)
                    setExpanded(true);
                  var child = await Constructor.construct(p.parentProps.type, { domain: node.domain, parent: toLite(node) as Lite<IProjectScope> } as T);
                  console.log(child);
                  if (!child)
                    throw "Error in new child";
                  var lastChild = nodes.filter(n => is(n.node.parent, node)).orderBy(n => n.node.routeId).lastOrNull();
                  var newChildIndex = (lastChild ? nodes.indexOf(lastChild) : index) + 1;
                  nodes.insertAt(newChildIndex, { node: child, source: nodeInfo, newMode: 'child' });
                  p.onFocus(child);
                }}><FontAwesomeIcon aria-hidden={true} icon={"diagram-subtask"} />
                </LinkButton>
              </div>
              <div className='ms-1 text-center'>
                <LinkButton
                  className=''
                  title={PSCMessage.InsertSibling.niceToString()}
                  onClick={e => {
                  e.preventDefault();                 
                  var newSibling = p.parentProps.type.New({ domain: node.domain, parent: node.parent } as T);
                  nodes.insertAt(index + 1, { node: newSibling, source: nodeInfo, newMode: 'sibling' });
                  p.onFocus(newSibling);
                }}><FontAwesomeIcon aria-hidden={true} icon={"diagram-next"} />
                </LinkButton>
              </div>
              <div className='mx-1 text-center'>
                <LinkButton
                  className=''
                  title={EntityControlMessage.Remove.niceToString()}
                  onClick={e => handleDelete(e, node, p.parentProps.deleteOperationKey, p.parentProps.reloadNodes, p.connections, p.parentProps.nodes.map(n => n.node))}>
                  <FontAwesomeIcon aria-hidden={true} icon={"trash-can"} />
                </LinkButton>
              </div>
            </div>}
          </div>
        </div>
      </div>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren
        key={n.node.id ?? n.node.temporalId}
        parentProps={p.parentProps}
        pscTreeHandle={p.pscTreeHandle}
        hasWriteAccess={p.hasWriteAccess}
        node={n.node}
        focusedNode={p.focusedNode}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onSaveAndRemoveLock={p.onSaveAndRemoveLock}
        onFocus={e => p.onFocus(e)}
        connections={p.connections}
        mouseIsInDetail={p.mouseIsInDetail}
      />)}
    </div>
  );
}

function useBeforeUnload(shouldWarn: boolean) {
  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (shouldWarn) {
        event.preventDefault();
        // For some browsers, setting a returnValue is necessary.
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [shouldWarn]);
}

export function useLooseChanges(hasChanges: boolean): void {

  let blocker = useBlocker(() => hasChanges);

  React.useEffect(() => {
    if (blocker.state === "blocked") {
      let proceed = window.confirm(JavascriptMessage.loseCurrentChanges.niceToString());
      if (proceed) {
        window.setTimeout(blocker.proceed, 0);
      } else {
        blocker.reset();
      }
    }
  }, [blocker]);
}

export function applyOldData<T extends IProjectScope>(nodeInfoList: NodeInfo<T>[], list: T[], oldData: NodeInfo<T>[] | undefined, hasWriteAccess: boolean, node: T): NodeInfo<T>[] {
  if (hasWriteAccess) {
    var prevNewGoal = oldData?.singleOrNull(g => Boolean(g.node.isNew) && g.newMode == null);
    var newNode = prevNewGoal && prevNewGoal.node.saving != 'saved' ? prevNewGoal.node : node;
    nodeInfoList.push({ node: newNode });
  }

  var prevSibling = oldData?.singleOrNull(g => g.node.saving != 'saved' && Boolean(g.node.isNew) && g.newMode == 'sibling');
  if (hasWriteAccess && prevSibling) {
    var index = oldData?.indexOf(prevSibling.source!);
    if (index && index != -1)
      nodeInfoList.insertAt(index + 1, prevSibling);
  }

  var prevChild = oldData?.singleOrNull(g => g.node.saving != 'saved' && Boolean(g.node.isNew) && g.newMode == 'child');
  if (hasWriteAccess && prevChild) {
    var index = oldData?.indexOf(prevChild.source!);
    if (index && index != -1)
      nodeInfoList.insertAt(index + 1, prevChild);
  }
  return nodeInfoList;
}

export function nodeHasChanges<T extends IProjectScope>(node: T): boolean {
  return node.isNew ? node.title != null : (node.saving == "error" || node.saving instanceof Promise);
}
