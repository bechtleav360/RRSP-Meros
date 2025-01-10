import * as React from 'react'
import { unstable_useBlocker, useParams } from "react-router-dom"
import { TypeContext, AutoLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, EntityControlMessage, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite, toLiteFat } from '@framework/Signum.Entities'
import { Operations } from '@framework/Operations'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, newLite, Type } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, classes } from '../../../../Framework/Signum/React/Globals'
import './ProjectPlannerPage.css'
import { KeyNames } from '../../../../Framework/Signum/React/Components'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { ProjectPlanEntity, ProjectWorkPackageEntity, ProjectWorkPackageOperation, WorkPackageConfigurationEntity, WorkPackageMessage, WPMoveModel } from '../Meros.Planning.WorkPackage'
import { CollaboratedUsers, errorMsg, isLockedByUser, isReadOnly, PSCClient } from '../../PSC/PSCClient'
import { PSCMessage, PSCMoveTo } from '../../PSC/Meros.Planning.PSC'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { CollectionMessage } from '../../../../Framework/Signum/React/Signum.External'
import { WorkPackageClient } from '../WorkPackageClient'
import { WorkPackagesSummary } from './WorkPackagesSummary'

type DraggedPosition = "Top" | "Bottom";
type DraggedError = "Error" | "Ok";

interface DraggedOverInfo {
  node: ProjectWorkPackageEntity;
  position: DraggedPosition;
  error: DraggedError
}

interface WPTreeHandle {
  draggedOver: DraggedOverInfo | undefined;
  draggedNode: ProjectWorkPackageEntity | undefined;
  setDraggedNode(node: ProjectWorkPackageEntity | undefined): void;
  setDraggedOver(node: DraggedOverInfo | undefined): void;
}

export default function ProjectPlannerPage(): string | React.JSX.Element {
  const params = useParams() as { projectPlanId: string | undefined };

  var projectPlan = useAPI(() => Navigator.API.fetch(newLite(ProjectPlanEntity, params.projectPlanId!)), [params.projectPlanId]);

  const forceUpdate = useForceUpdate();

  const [draggedNode, setDraggedNode] = React.useState<ProjectWorkPackageEntity | undefined>(undefined);
  const [draggedOver, setDraggedOver] = React.useState<DraggedOverInfo | undefined>(undefined);

  const [expandedLevel, setExpandedLevel] = React.useState(1);
  const [hideDetail, setHideDetail] = React.useState(false);

  const [mouseIsInDetail, setMouseIsInDetail] = React.useState(false);
  const detailDiv = React.useRef<HTMLDivElement>(null);

  const [focused, setFocused] = React.useState<Lite<ProjectWorkPackageEntity> | undefined>(undefined);
  var hasWriteAccess = React.useMemo(() => ProjectWorkPackageEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectWorkPackageEntity[] | null) => projectPlan == null ? null : Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [
      { token: ProjectWorkPackageEntity.token(p => p.entity.projectPlan), value: projectPlan },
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
    var newWorkPackage = prevNewWorkPackage && prevNewWorkPackage.saving != 'saved' ? prevNewWorkPackage : ProjectWorkPackageEntity.New({ projectPlan: toLite(projectPlan!) });
    if (hasWriteAccess)
      list.push(newWorkPackage);
    return list;
  }), [projectPlan], { avoidReset: true });

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  var newNode = nodes?.single(n => Boolean(n.isNew));
  React.useEffect(() => {
    if (newNode && focused && focused.id == null)
      setFocused(toLiteFat(newNode));
  }, [newNode, newNode?.temporalId]);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = `ProjectPlan${params.projectPlanId}`;

  const signalRConnection = useSignalRConnection("/api/wphub");
  const [connections, reloadConnections] = useAPIWithReload(() => signalRConnection && signalRConnection.state == HubConnectionState.Connected ?
    signalRConnection?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [signalRConnection?.state, hubKey], { avoidReset: true });

  useBeforeUnload(Boolean(nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise))));
  useLooseChanges(Boolean(nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise))));

  useSignalRGroup(signalRConnection, {
    enterGroup: co => co.send("EnterPlanner", hubKey, user),
    exitGroup: co => co.send("ExitPlanner", hubKey),
    deps: []
  });

  useSignalRCallback(signalRConnection, "ReloadNodes", () => {
    reloadNodes();
  }, []);

  useSignalRCallback(signalRConnection, "UsersChanged", () => reloadConnections(), []);

  if (connections === undefined)
    return JavascriptMessage.loading.niceToString();

  const maxLevel = nodes?.max(n => (n.routeId?.split('.').length ?? 1) - 1) ?? 0;

  function handleFocus(node: ProjectWorkPackageEntity) {

    if (!hasWriteAccess)
      return;

    var readOnly = isReadOnly(node, connections ?? []);
    var lockedByMe = isLockedByUser(node, connections ?? []);

    if (is(focusedNode, node) && (lockedByMe || readOnly))
      return;

    if (focusedNode && !is(focusedNode, node)) {
      handleSaveAndRemoveLock(focusedNode);
    }

    setFocused(toLite(node, node.isNew));

    if (!node.isNew) {
      if (!readOnly) {
        signalRConnection?.send("AddLock", hubKey, toLite(node));
      }
    }

  }

  function handleSaveAndRemoveLock(node: ProjectWorkPackageEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || GraphExplorer.hasChanges(cloned) && typeof saving != "object") {
      node.saving = Operations.API.executeEntity(cloned, ProjectWorkPackageOperation.Save).then(g => {
        node.saving = "saved"
        forceUpdate();
        if (lite.id) {
          signalRConnection?.send("RemoveLock", hubKey, lite);
        }
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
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

  var focusedNode = nodes?.singleOrNull(n => is(n, focused));
  var ctx = focusedNode ? TypeContext.root(focusedNode).subCtx({ formGroupStyle: 'Basic', readOnly: isReadOnly(focusedNode, connections) }) : null;

  return (
    <div>
      <div className="row mb-1">
        <div className="col-sm-9 d-flex justify-content-end">
          <CollaboratedUsers connections={connections} />
          {projectPlan && <button className='btn btn-sm btn-outline-secondary' onClick={e => {
            e.preventDefault();
            WorkPackageClient.API.exportWorkPackagesToExcel(toLite(projectPlan!));
          }}>{PSCMessage.ExportToExcel.niceToString()}</button>}
          {projectPlan && <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
            e.preventDefault();
            MessageModal.show({
              title: WorkPackageMessage.Summary.niceToString(),
              message: <WorkPackagesSummary projectId={projectPlan.id?.toString()!} workPackages={nodes} configuration={configuration} />,
              size: 'lg',
              style: 'info',
              buttons: 'ok'
            })
          }}>{WorkPackageMessage.Summary.niceToString()}</button>
        </div>
      </div>
      <div className='d-flex'>
        <div className='border' style={{ flexGrow: 1, maxHeight: '88vh', overflowY: 'auto', overflowX: 'hidden', display: 'inline-block' }}>
          {nodes?.filter(n => n.parent == null || n.isNew).map((g, index) =>
            <NodeWithChildren
              key={g.id ?? g.temporalId}
              wpTreeHandle={{
                draggedOver,
                draggedNode,
                setDraggedOver,
                setDraggedNode
              }}
              hasWriteAccess={hasWriteAccess}
              node={g}
              nodes={nodes}
              focusedNode={focused}
              level={1}
              expandedLevel={expandedLevel}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={(e) => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              mouseIsInDetail={mouseIsInDetail}
              onReload={reloadNodes}
            />
          )}
        </div>
        <div className='ms-1 border' style={{ width: hideDetail ? 50 : '50%', maxHeight: '88vh', overflowY: 'auto', overflowX: 'hidden' }}>
        </div>
      </div>
    </div>
  );
}

function NodeWithChildren(p: {
  wpTreeHandle: WPTreeHandle,
  hasWriteAccess: boolean,
  node: ProjectWorkPackageEntity,
  nodes: ProjectWorkPackageEntity[],
  focusedNode?: Lite<ProjectWorkPackageEntity>,
  level: number,
  expandedLevel: number,
  onFocus: (n: ProjectWorkPackageEntity) => void,
  onSaveAndRemoveLock: (n: ProjectWorkPackageEntity) => void,
  onReload: () => void,
  connections: PSCClient.PSCConnection[],
  mouseIsInDetail: boolean
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const children = p.nodes.filter(n => is(n.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || node.isNew);

  const [isClickInside, setIsClickInside] = React.useState(false);
  const rowDiv = React.useRef<HTMLDivElement>(null);

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

  function handleDragStart(e: React.DragEvent<any>) {
    e.dataTransfer.setData('text', "start"); //cannot be empty string
    e.dataTransfer.effectAllowed = "move";
    p.wpTreeHandle.setDraggedNode(p.node);
  }

  function handleDragOver(e: React.DragEvent<any>) {
    e.preventDefault();
    const de = e.nativeEvent as DragEvent;
    const span = e.currentTarget as HTMLElement;
    const newPosition = getOffset(de.pageY, span.getBoundingClientRect());
    const newError = getError(newPosition);
    if (de.dataTransfer)
      de.dataTransfer.dropEffect = newError == "Error" ? "none" : "move";

    const tree = p.wpTreeHandle;

    if (tree.draggedOver == null ||
      !is(tree.draggedOver.node, p.node) ||
      tree.draggedOver.position != newPosition ||
      tree.draggedOver.error != newError) {

      p.wpTreeHandle.setDraggedOver({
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
    var dragging = p.wpTreeHandle.draggedNode;
    var over = p.wpTreeHandle.draggedOver?.node;

    if (is(dragging, over))
      return 'Error';

    if (over?.isNew && position == 'Bottom')
      return 'Error';

    if (dragging && over && !over.isNew && over.routeId!.startsWith(dragging.routeId!))
      return 'Error';

    return "Ok";
  }

  function handleDragEnd(e: React.DragEvent<any>) {
    p.wpTreeHandle.setDraggedOver(undefined);
    p.wpTreeHandle.setDraggedNode(undefined);
  }

  function handleDrop(e: React.DragEvent<any>) {
    const dragged = p.wpTreeHandle.draggedNode!;
    const over = p.wpTreeHandle.draggedOver!;

    p.wpTreeHandle.setDraggedOver(undefined);
    p.wpTreeHandle.setDraggedNode(undefined);

    if (over.error == "Error")
      return;

    var model = WPMoveModel.New({ sibling: toLite(over.node, over.node.isNew), moveTo: over.position == 'Top' ? PSCMoveTo.value('Before') : PSCMoveTo.value('After') });
    Operations.API.executeEntity(dragged, ProjectWorkPackageOperation.Move, model).then(g => p.onReload());
  }

  function draggingStyle(): React.CSSProperties | undefined {
    var over = p.wpTreeHandle.draggedOver;
    if (!over || !is(over.node, p.node))
      return;

    var borderStyle = `8px solid ${over.error == 'Error' ? 'red' : 'lightgray'}`;

    return over.position == 'Top' ? { borderTop: borderStyle } : { borderBottom: borderStyle };
  }

  return (
    <div key={node.id}>
      <div className='d-flex align-items-center'>
        <a href="#" style={{ marginLeft: (p.level - 1) * 30, marginRight: 5, visibility: node.isNew || !hasChild ? 'hidden' : undefined }} onClick={e => {
          e.preventDefault();
          setExpanded(a => !a);
        }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} /></a>

        <div ref={rowDiv} className={classes('d-flex pscrow', editMode ? 'editing' : undefined)}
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
              p.onSaveAndRemoveLock(ctx.value);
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
                <AutoLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} 
                  valueHtmlAttributes={{
                    style: { cursor: ctx.readOnly ? 'not-allowed' : undefined },
                    onKeyDown: key => {
                      if (key.ctrlKey && key.key == KeyNames.enter) {
                        key.preventDefault();
                        key.stopPropagation();
                        var isNew = Boolean(node.isNew);
                        p.onSaveAndRemoveLock(node);
                        if (!isNew) {
                          var sibling = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) } as any);
                          Operations.API.executeEntity(sibling, ProjectWorkPackageOperation.Save).then(g => {
                            p.onReload();
                            p.onFocus(g.entity);
                          });
                        }
                      }
                    }
                  }}
                  helpText={errorMsg(node, ctx.memberInfo(n => n.title))}
                />
              </AutoFocus>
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
                <a href='#' className='' title={PSCMessage.AddChild.niceToString()} onClick={e => {
                  e.preventDefault();
                  p.onSaveAndRemoveLock(node);
                  var child = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId) } as any);
                  Operations.API.executeEntity(child, ProjectWorkPackageOperation.Save).then(g => p.onReload());                  
                }}><FontAwesomeIcon icon={"diagram-subtask"} />
                </a>
              </div>
              <div className='ms-1 text-center'>
                <a href='#' className='' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
                  e.preventDefault();
                  p.onSaveAndRemoveLock(node);
                  var sibling = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) } as any);
                  Operations.API.executeEntity(sibling, ProjectWorkPackageOperation.Save).then(g => p.onReload());
                }}><FontAwesomeIcon icon={"diagram-next"} />
                </a>
              </div>
              <div className='mx-1 text-center'>
                <a href='#' className='' title={EntityControlMessage.Remove.niceToString()}
                  onClick={e => handleDelete(e, node, ProjectWorkPackageOperation.Delete.key, p.onReload, p.connections, p.nodes)}>
                  <FontAwesomeIcon icon={"trash-can"} />
                </a>
              </div>
            </div>}
          </div>
        </div>
      </div>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren
        key={n.id}
        wpTreeHandle={p.wpTreeHandle}
        hasWriteAccess={p.hasWriteAccess}
        node={n}
        nodes={p.nodes}
        focusedNode={p.focusedNode}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onSaveAndRemoveLock={p.onSaveAndRemoveLock}
        onFocus={e => p.onFocus(e)}
        connections={p.connections}
        mouseIsInDetail={p.mouseIsInDetail}
        onReload={p.onReload}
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

  let blocker = unstable_useBlocker(() => hasChanges);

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

async function handleDelete(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>, node: ProjectWorkPackageEntity, operationKey: string, onRefresh: () => void, connections: PSCClient.PSCConnection[] | null, nodes: ProjectWorkPackageEntity[]): Promise<void> {
  e.preventDefault();
  var locked = connections!.flatMap(c => c.locked);
  var lockedChilds = nodes.filter(n => !n.isNew && !is(n, toLite(node)) && locked.some(l => is(l, toLite(n))) && n.routeId!.startsWith(node.routeId!));
  if (lockedChilds.length > 0) {
    await MessageModal.show({
      title: JavascriptMessage.error.niceToString(),
      message: PSCMessage.YouCanNotDeleteThisNodeBecauseSomeChildOfThisNodeAreLockedByOtherUsersLockedNodeRouteIdAre0.niceToString().formatHtml(<div>{lockedChilds.map(c => <strong style={{ color: 'red' }} > {getToString(c)}</strong >).joinCommaHtml(CollectionMessage.And.niceToString())}</div>),
      buttons: "ok",
      icon: "error",
      style: "error",
    });
    return;
  }

  var result = await MessageModal.show({
    title: OperationMessage.Confirm.niceToString(),
    message: PSCMessage.PleaseConfirmYouWantToDeleteNode0WithAllSubNodes.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(node)}</strong>),
    buttons: "yes_no",
    icon: "warning",
    style: "warning",
  });

  if (result == 'yes') {
    Operations.API.deleteEntity(node, operationKey).then(() => {
      Operations.notifySuccess();
      onRefresh();
    });
  }
}
