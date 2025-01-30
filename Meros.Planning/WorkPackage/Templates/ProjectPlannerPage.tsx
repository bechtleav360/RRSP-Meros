import * as React from 'react'
import { unstable_useBlocker, useParams } from "react-router-dom"
import { TypeContext, AutoLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate, useSize, useThrottle, useUpdatedRef, useVersion } from '@framework/Hooks'
import { Entity, EntityControlMessage, JavascriptMessage, Lite, OperationMessage, getToString, is, liteKey, toLite, toLiteFat } from '@framework/Signum.Entities'
import { Operations } from '@framework/Operations'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, newLite } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, classes, softCast } from '../../../../Framework/Signum/React/Globals'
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
import { DateTime } from 'luxon'
import { Color, Gradient } from '../../../../Framework/Signum/React/Basics/Color'
import { Rule } from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/Rule'
import { translate } from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import TextEllipsis from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { useEffect } from 'react'
import { parseIcon } from '../../../../Framework/Signum/React/Components/IconTypeahead'
import ErrorModal from '../../../../Framework/Signum/React/Modals/ErrorModal'

interface NodeInfo {
  node: ProjectWorkPackageEntity;
  source?: NodeInfo;
  newMode?: "sibling" | "child";
}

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

const LINE_COLOR = '#e2e6e9';
const HEADER_COLOR = '#f8f9fa';
const WP_DONE = '#75b798';
const WP_DEFAULT = '#d1e7dd';
const WEEK_DAY = '#6C757D';

export default function ProjectPlannerPage(): string | React.JSX.Element {
  const params = useParams() as { projectPlanId: string | undefined };

  const svgRef = React.useRef<SVGSVGElement>(null);

  const [version, updateVersion] = useVersion();

  const [expandedNodes, setExpandedNodes] = React.useState<number[]>([]);
  const divRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    console.log('useEffect divRef');

    if (divRef.current) {

      const observer = new ResizeObserver((entries) => {
        for (let entry of entries) {
          updateVersion();
        }
      });

      observer.observe(divRef.current);

      return () => {
        observer.disconnect();
      };
    }
  }, [divRef?.current]);

  var projectPlan = useAPI(() => Navigator.API.fetch(newLite(ProjectPlanEntity, params.projectPlanId!)), [params.projectPlanId]);

  const [draggedNode, setDraggedNode] = React.useState<ProjectWorkPackageEntity | undefined>(undefined);
  const [draggedOver, setDraggedOver] = React.useState<DraggedOverInfo | undefined>(undefined);

  const [isInfoExpanded, setIsInfoExpanded] = React.useState(true);
  const [focused, setFocused] = React.useState<Lite<ProjectWorkPackageEntity> | undefined>(undefined);
  var hasWriteAccess = React.useMemo(() => ProjectWorkPackageEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = React.useMemo(() => new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }), []);
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo[] | null) => projectPlan == null ? null : Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [
      { token: ProjectWorkPackageEntity.token(p => p.entity.projectPlan), value: projectPlan },
    ],
  }).then(list => {
    console.log('useAPI Reload');

    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo>({ node: n}));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.description = oldItem.node.description;
        newItem.purpose = oldItem.node.purpose;
        newItem.requirements = [...oldItem.node.requirements];
        newItem.minimumEffort = oldItem.node.minimumEffort;
        newItem.riskDrivenEffort = oldItem.node.riskDrivenEffort;
        newItem.plannedEffort = oldItem.node.plannedEffort;
        newItem.assignedTo = oldItem.node.assignedTo;
        newItem.deliverables = [...oldItem.node.deliverables];
        newItem.prerequisites = [...oldItem.node.prerequisites];
        newItem.risks = [...oldItem.node.risks];
        newItem.type = oldItem.node.type;
        newItem.sprintNumber = oldItem.node.sprintNumber;
        newItem.weekNumber = oldItem.node.weekNumber;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    if (hasWriteAccess) {
      var prevNewGoal = oldData?.singleOrNull(g => Boolean(g.node.isNew) && g.newMode == null);
      var newNode = prevNewGoal && prevNewGoal.node.saving != 'saved' ? prevNewGoal.node : ProjectWorkPackageEntity.New({ projectPlan: toLite(projectPlan!) });
      nodeInfoList.push({ node: newNode});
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
  }), [projectPlan], { avoidReset: true });

  const [viewStartDate, setViewStartDate] = React.useState(DateTime.now().startOf('day').startOf('week'));
  const [viewEndDate, setViewEndDate] = React.useState(DateTime.now().plus({ 'day': 30 }));

  React.useEffect(() => {
    console.log('useEffect startDate and endDate');
    if (!nodes)
      return;

    var startDate = DateTime.fromISO(nodes.min(n => n.node.startDate)!).startOf('day').startOf('week');
    if (startDate.isValid && startDate < viewStartDate)
      setViewStartDate(startDate);
    var endDate = DateTime.fromISO(nodes?.max(n => n.node.endDate)!).endOf('week');
    if (endDate.isValid && endDate > viewEndDate)
      setViewEndDate(endDate);
  }, [nodes, version]);

  var configuration = useAPI(() => projectPlan && Finder.fetchEntities({
    queryName: WorkPackageConfigurationEntity,
    filterOptions: [{ token: WorkPackageConfigurationEntity.token(wp => wp.project), value: projectPlan.project }]
  }).then(list => list.singleOrNull()), [projectPlan]);

  var newNode = React.useMemo(() => nodes?.single(n => n.node.isNew && n.newMode == null).node, [nodes]);
  React.useEffect(() => {
    if (newNode && focused && focused.id == null)
      setFocused(toLite(newNode, true));
  }, [newNode?.temporalId]);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = `ProjectPlan${params.projectPlanId}`;

  const signalRConnection = useSignalRConnection("/api/wphub");
  const [connections, reloadConnections] = useAPIWithReload(() => signalRConnection && signalRConnection.state == HubConnectionState.Connected ?
    signalRConnection?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [signalRConnection?.state, hubKey], { avoidReset: true });

  useBeforeUnload(Boolean(nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise))));
  useLooseChanges(Boolean(nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise))));

  useSignalRGroup(signalRConnection, {
    enterGroup: co => co.send("EnterPlanner", hubKey, user),
    exitGroup: co => co.send("ExitPlanner", hubKey),
    deps: []
  });

  useSignalRCallback(signalRConnection, "ReloadNodes", () => {
    reloadNodes();
  }, []);

  useSignalRCallback(signalRConnection, "UsersChanged", () => reloadConnections(), []);

  if (connections === undefined || nodes === undefined || configuration === undefined)
    return JavascriptMessage.loading.niceToString();

  var focusedNode = nodes?.singleOrNull(n => is(n.node, focused))?.node;

  function handleFocus(node: ProjectWorkPackageEntity) {

    if (!hasWriteAccess)
      return;

    var readOnly = isReadOnly(node, connections ?? []);
    var lockedByMe = isLockedByUser(node, connections ?? []);

    if (is(focusedNode, node) && (lockedByMe || readOnly))
      return;

    if (focusedNode && !is(focusedNode, node)) {
      var nodeInfo = nodes!.singleOrNull(n => is(n.node, focused));
      if (nodeInfo) {
        if (nodeInfo.newMode != null && nodeInfo.node.title == null) {
          nodes!.remove(nodeInfo);
        }
        else {
          handleSaveAndRemoveLock(nodeInfo);
        }
      }
    }

    setFocused(toLite(node, node.isNew));

    if (!(node.isNew || readOnly)) {
      signalRConnection?.send("AddLock", hubKey, toLite(node));
    }

  }

  function handleSaveAndRemoveLock(ni: NodeInfo) {
    var node = ni.node;
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;

    if (typeof saving == "object")
      return;

    if (node.isNew || GraphExplorer.hasChanges(cloned)) {
      node.saving = Operations.API.executeEntity(cloned, ni.newMode == 'sibling' ? ProjectWorkPackageOperation.CreateSibling : ProjectWorkPackageOperation.Save,
        ni.newMode == 'sibling' ? toLite(ni.source!.node, ni.source!.node.isNew) : null).then(g => {
          nodes!.filter(n => n.source && is(n.source.node, node)).forEach(n => n.source!.node = g.entity);
          node.saving = "saved";
          updateVersion();
          if (lite.id) {
            signalRConnection?.send("RemoveLock", hubKey, lite);
          }
        }, error => {
          if (error instanceof ValidationError) {
            GraphExplorer.setModelState(node, error.modelState, "");
          }
          node.saving = "error";
          updateVersion();
        });
    } else {
      if (node.modified)
        node.modified = false;
      signalRConnection?.send("RemoveLock", hubKey, lite);
    }
  }
  var isMobile = window.innerWidth < 768;
  console.log('== Page refreshed');
  return (
    <div>
      {projectPlan && <div>
        <a href='#' onClick={e => {
          e.preventDefault();
          AppContext.navigate(Navigator.navigateRoute(projectPlan!.project))
        }}>{getToString(projectPlan.project)}</a>
        <FontAwesomeIcon className='mx-2' icon='chevron-right' />
        {projectPlan?.name}
        <FontAwesomeIcon className='mx-2' icon='chevron-right' />
        {ProjectWorkPackageEntity.nicePluralName()}
      </div>}
      <div className="d-flex mb-2">
        <div className="col-sm-3">
        </div>
        <div className="col-sm-9 p-0 d-flex justify-content-end">
          <CollaboratedUsers connections={connections} />
          {projectPlan && <button className='btn btn-sm btn-outline-secondary' onClick={e => {
            e.preventDefault();
            WorkPackageClient.API.exportWorkPackagesToExcel(toLite(projectPlan!));
          }}>{PSCMessage.ExportToExcel.niceToString()}</button>}
          {projectPlan && nodes && <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
            e.preventDefault();
            MessageModal.show({
              title: WorkPackageMessage.Summary.niceToString(),
              message: <WorkPackagesSummary projectId={projectPlan!.id?.toString()!} workPackages={nodes.map(n => n.node)} configuration={configuration} />,
              size: 'lg',
              style: 'info',
              buttons: 'ok'
            })
          }}>{WorkPackageMessage.Summary.niceToString()}</button>}
        </div>
      </div>
      <div className='d-flex border p-0'>
        <div className={classes('', isInfoExpanded ? "col-xs-12 col-sm-6" : "col-sm-4")} >
          <div className='d-flex align-items-center' style={{ height: 80, backgroundColor: HEADER_COLOR }}>
            <div className={classes('d-flex justify-content-between', isInfoExpanded ? "col-sm-6" : "col-sm-9")} >
              <div className='ms-2'>
                {WorkPackageMessage.Name.niceToString()}
                <FontAwesomeIcon className='ms-1' icon='info-circle' style={{ fontSize: 10 }} title={WorkPackageMessage.WorkPackageWPNameWithHierarchyProjectPhaseWorkPackageWPMilestoneMSUserStoryUSTask.niceToString()} />
              </div>
            </div>
            <div className={classes('d-flex justify-content-between', isInfoExpanded ? "col-sm-6" : "col-sm-3")}>
              <div className='ms-1'>
                {WorkPackageMessage.Info.niceToString()}
                <FontAwesomeIcon className='ms-1' icon='info-circle' style={{ fontSize: 10 }} title={WorkPackageMessage.WorkPackageBasicInfoStartDateEndDateProgress.niceToString()} />
              </div>
              {!isMobile && <button className='btn btn-sm border-0' onClick={e => {
                e.preventDefault();
                setIsInfoExpanded(a => !a);
              }}><FontAwesomeIcon icon={isInfoExpanded ? 'chevron-double-left' : 'chevron-double-right'} /></button>}
            </div>
          </div>
          {nodes?.filter(n => n.node.parent == null || expandedNodes.contains(Number(n.node.parent.id))).map((g, index) =>
            <WorkPackageRow
              key={g.node.id ?? g.node.temporalId}
              wpTreeHandle={{
                draggedOver,
                draggedNode,
                setDraggedOver,
                setDraggedNode
              }}
              hasWriteAccess={hasWriteAccess}
              node={g.node}
              nodes={nodes}
              focusedNode={focused}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={(e) => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              onReload={() => {
                updateVersion();
                reloadNodes();
              }}
              isInfoExpanded={isInfoExpanded}
              expandedNodes={expandedNodes}
              setExpanded={node => {
                if (expandedNodes.contains(Number(node.id))) {
                  setExpandedNodes(list => list.filter(n => n != node.id))
                } else {
                  setExpandedNodes(list => [...list, Number(node.id)]);
                }
              }}
            />
          )}
        </div>
        {!isMobile && <div className={classes('p-0', isInfoExpanded ? "col-xs-0 col-lg-6" : "col-xs-0 col-lg-8")} ref={divRef} >
          {nodes && divRef?.current != null && svgRef != null && <ProjectWorkPackagesChart
            div={divRef.current!}
            svgRef={svgRef}
            startDate={viewStartDate}
            endDate={viewEndDate}
            setStartDate={setViewStartDate}
            setEndDate={setViewEndDate}
            configuration={configuration}
            nodes={nodes}
            version={version}
            expandedNodes={expandedNodes}
            onRefresh={updateVersion}
          />}
        </div>}
      </div>
    </div>
  );
}

function WorkPackageRow(p: {
  wpTreeHandle: WPTreeHandle,
  hasWriteAccess: boolean,
  node: ProjectWorkPackageEntity,
  nodes: NodeInfo[],
  focusedNode?: Lite<ProjectWorkPackageEntity>,
  onFocus: (n: ProjectWorkPackageEntity) => void,
  onSaveAndRemoveLock: (n: NodeInfo) => void,
  onReload: () => void,
  connections: PSCClient.PSCConnection[],
  isInfoExpanded: boolean,
  expandedNodes: number[],
  setExpanded: (node: ProjectWorkPackageEntity) => void
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const children = p.nodes.filter(n => is(n.node.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || node.isNew);

  const [isClickInside, setIsClickInside] = React.useState(false);
  const rowDiv = React.useRef<HTMLDivElement>(null);
  const [disableAutoFocus, setDisableAutoFocus] = React.useState(false);

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
  var isExpanded = node.id && p.expandedNodes.contains(Number(node.id));
  var nodeInfo = p.nodes.single(n => is(n.node, node));
  const level = nodeInfo.newMode != null ? nodeInfo.source!.node.routeId!.match(/\./g)!.length : node.isNew ? 1 : node.routeId!.match(/\./g)!.length;
  var index = p.nodes.indexOf(nodeInfo);
  var infoIsReadOnly = ctx.readOnly || children.length > 0 ? true : undefined;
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
  console.log('== Row refreshed');
  return (
    <div style={{ position: 'relative' }}>
      {focusedUsers.length > 0 && <div style={{ position: 'absolute', top: -14, right: 0 }}>
        <div className='d-flex align-items-center'>
          {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)}
        </div>
      </div>}
      <div ref={rowDiv} className={classes('row pscrow m-0', editMode ? 'editing' : undefined)}
        style={{
          minHeight: 50, borderBottom: `1px solid ${LINE_COLOR}`, backgroundColor: !node.isNew && editMode ? '#add8e666' : ctx.readOnly ? '#bfbfbf66' : undefined,
          flexGrow: 1,
          alignItems: 'center',
          ...draggingStyle()
        }}

        {...{ 'data-psc-id': node.id }}

        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDrop={handleDrop}

        onMouseDown={e => { console.log('on mouse down'); setIsClickInside(Boolean(rowDiv.current?.contains(e.target as Node))); }}
        onMouseLeave={(e => setIsClickInside(false))}

        onBlur={e => {
          var detail = DomUtils.closest(e.relatedTarget as HTMLElement, "div.psc-detail");
          var targetRow = DomUtils.closest(e.relatedTarget as HTMLElement, "div.pscrow");
          var isModal = DomUtils.closest(e.relatedTarget as HTMLElement, ".modal");

          if (!detail && !isClickInside && (targetRow == null || targetRow.dataset.pscId != node.id)) {
            p.onSaveAndRemoveLock(nodeInfo);
          }
          if (!isModal)
            setDisableAutoFocus(false);
        }}

        onClick={e => {
          console.log('on click');
          p.onFocus(ctx.value);
        }}

        onFocus={e => {
          setDisableAutoFocus(true);
          p.onFocus(ctx.value);
        }}
      >
        <div className={classes('d-flex align-items-center', p.isInfoExpanded ? 'col-sm-6' : 'col-sm-9')}>
          <a href="#" style={{ marginLeft: (level - 1) * 20, visibility: node.isNew || !hasChild ? 'hidden' : undefined, color: 'black' }}
            onClick={e => {
              e.preventDefault();
              p.setExpanded(node);
            }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} /></a>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            padding: !(ctx.readOnly || ctx.value.error || node.modified || editMode) ? 4 : 2,
            boxSizing: 'border-box',
            cursor: ctx.readOnly ? 'not-allowed' : undefined,
            flexGrow: 1,
          }} >
            <div className='mx-1' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined }} >
              <small>{node.routeId!}</small>
            </div >
            <div style={{ flexGrow: 1, marginRight: 5 }}>
              <AutoFocus  disabled={!is(node, p.focusedNode) || disableAutoFocus}>
                <AutoLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} placeholderLabels
                  valueHtmlAttributes={{                    
                    title: ctx.value.title,
                    style: { cursor: ctx.readOnly ? 'not-allowed' : undefined, border: 0 },
                    onKeyDown: key => {
                      if (key.key == KeyNames.esc && nodeInfo.newMode != null) {
                        key.preventDefault();
                        key.stopPropagation();
                        var sn = p.nodes.single(n => is(n.node, nodeInfo.source!.node));
                        p.nodes.remove(nodeInfo);
                        p.onFocus(sn.node);
                      }
                      else if (key.ctrlKey && key.key == KeyNames.enter) {
                        key.preventDefault();
                        key.stopPropagation();
                        if (node.isNew && nodeInfo.newMode == null) {
                          p.onSaveAndRemoveLock(nodeInfo);
                        }
                        else if (!node.isNew || nodeInfo.source != null) {
                          var newSibling = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: node.parent });
                          p.nodes.insertAt(index + 1, { node: newSibling, source: nodeInfo, newMode: 'sibling'});
                          p.onFocus(newSibling);
                        }
                      }
                    }
                  }}
                />
              </AutoFocus>
              <span style={{ position: 'absolute', marginTop: -15 }}>{errorMsg(node, ctx.memberInfo(n => n.title))}</span>
            </div>
          </div>
        </div>

        <div className={classes('d-flex align-items-center', p.isInfoExpanded ? 'col-sm-6' : 'col-sm-3')}>

          <div className="d-flex p-0">
            {p.isInfoExpanded && <div className="col-sm-8 d-flex p-0">
              <DateInput ctx={ctx.subCtx(wp => wp.startDate)} onRefresh={forceUpdate} readOnly={infoIsReadOnly} />
              <DateInput ctx={ctx.subCtx(wp => wp.endDate)} onRefresh={forceUpdate} readOnly={infoIsReadOnly} />
              <div className="d-flex align-items-center me-1" style={{ backgroundColor: infoIsReadOnly ? '#e9ecef' : undefined, flexGrow: 1 }}>
                <input className='form-control form-control-sm p-0' inputMode='numeric' min='0' style={{ height: 31, width: '100%', border: 0 }}
                  readOnly={infoIsReadOnly}
                  disabled={infoIsReadOnly}
                  value={workingDaysBetween(ctx.value.startDate, ctx.value.endDate)}
                  onInput={e => {
                    const input = e.currentTarget;
                    if (!input.validity.valid || !ctx.value.startDate) {
                      input.value = '';
                      ctx.value.endDate = null;
                      ctx.value.effectiveDuration = 0;
                    }
                    else {
                      var value = parseInt(input.value);
                      ctx.value.endDate = addWorkingDays(ctx.value.startDate, value);
                      ctx.value.effectiveDuration = value;
                    }
                    ctx.value.modified = true;
                    forceUpdate();
                  }}
                  onChange={e => {

                  //  if (!ctx.value.startDate || !e.target.value) {
                  //    ctx.value.endDate = null;
                  //    ctx.value.effectiveDuration = 0;
                  //  }
                  //  else {
                  //    var value = parseInt(e.target.value);
                  //    ctx.value.endDate = addWorkingDays(ctx.value.startDate, value);
                  //    ctx.value.effectiveDuration = value;
                  //  }
                  //  ctx.value.modified = true;
                  //  forceUpdate();
                  }}
                />
                <small className=''>{WorkPackageMessage.Days.niceToString()[0]}</small>
              </div>
            </div>}
            <div className={classes("d-flex p-0 align-items-center", p.isInfoExpanded ? "col-sm-4" : "col-sm-12")} >
              <AutoLine ctx={ctx.subCtx(wp => wp.progress)}
                valueHtmlAttributes={{ style: { border: 0, backgroundColor: infoIsReadOnly ? '#e9ecef' : undefined } }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly} />
              {<div className='d-flex row-actions ms-1' style={{ visibility: ctx.readOnly || ctx.value.isNew ? 'hidden' : undefined }}>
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
                    if (!isExpanded)
                      p.setExpanded(node);
                    var child = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: toLite(node) } as any);
                    var lastChild = p.nodes.filter(n => is(n.node.parent, node)).orderBy(n => n.node.routeId).lastOrNull();
                    var newChildIndex = (lastChild ? p.nodes.indexOf(lastChild) : index) + 1;
                    p.nodes.insertAt(newChildIndex, { node: child, source: nodeInfo, newMode: 'child'});
                    p.onFocus(child);
                  }}><FontAwesomeIcon icon={"diagram-subtask"} />
                  </a>
                </div>
                <div className='ms-1 text-center'>
                  <a href='#' className='' title={PSCMessage.InsertSibling.niceToString()} onClick={e => {
                    e.preventDefault();
                    var newSibling = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: node.parent });
                    p.nodes.insertAt(index + 1, { node: newSibling, source: nodeInfo, newMode: 'sibling'});
                    p.onFocus(newSibling);
                  }}><FontAwesomeIcon icon={"diagram-next"} />
                  </a>
                </div>
                <div className='ms-1 text-center'>
                  <a href='#' className='' title={EntityControlMessage.Remove.niceToString()}
                    onClick={e =>
                    //MessageModal.show({ message: 'hi', title: 'hi', buttons: 'ok' })
                    {
                      setDisableAutoFocus(true);
                      Navigator.view(node).then(a => {
                        setDisableAutoFocus(false);
                        p.onReload();
                      })
                    }}>
                    <FontAwesomeIcon icon={"arrow-up-right-from-square"} />
                  </a>
                </div>
                <div className='ms-1 text-center'>
                  <a href='#' className='' title={EntityControlMessage.Remove.niceToString()}
                    onClick={e => handleDelete(e, node, ProjectWorkPackageOperation.Delete.key, p.onReload, p.connections, p.nodes.map(n => n.node))}>
                    <FontAwesomeIcon icon={"trash-can"} />
                  </a>
                </div>
              </div>}
            </div>
          </div>
        </div>
      </div>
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

interface DateInputProps {
  ctx: TypeContext<string | null>;
  onRefresh: () => void
  readOnly?: boolean,
}

function DateInput({ ctx, onRefresh, readOnly }: DateInputProps) {
  var format = 'dd/MM/yyyy';
  return (<input className='form-control form-control-sm px-1 me-1' type='text'
    readOnly={readOnly}
    disabled={readOnly}
    placeholder='dd/mm/yyyy'
    onChange={onRefresh}
    onBlur={e => {
      if (!e.target.value)
        return;

      var d = DateTime.fromFormat(e.target.value, format);
      if (!d.isValid) {
        e.preventDefault();
        e.target.style.border = '1px solid red';
        e.target.title = WorkPackageMessage.DateIsInvalid.niceToString();

        e.target.focus();
      }
      else {
        e.target.style.border = '0';
        e.target.title = '';
        if (ctx.value != e.target.value) {
          ctx.value = d.toISODate();
          onRefresh();
        }
      }
    }}
    value={ctx.value ? DateTime.fromISO(ctx.value).toFormat(format) : ''}
    style={{ border: 0, height: 31, width: 103 }} />
  );
}


interface PlanDay {
  day: string;
  isSaturday: boolean;
  weekStart: string;
  monthStart: string;
  quarterStart: string;
  yearStart: string;
}

function ProjectWorkPackagesChart(p: {
  div: HTMLDivElement,
  svgRef: React.RefObject<SVGSVGElement>,
  nodes: NodeInfo[],
  startDate: DateTime,
  endDate: DateTime,
  configuration: WorkPackageConfigurationEntity | null,
  version: number;
  expandedNodes: number[],
  setStartDate: React.Dispatch<React.SetStateAction<DateTime>>,
  setEndDate: React.Dispatch<React.SetStateAction<DateTime>>,
  onRefresh: () => void,
}) {
  const [mouseIsDown, setMouseIsDown] = React.useState(false);
  const [mouseIsMoved, setMouseIsMoved] = React.useState(false);
  
  var viewDaysCount = p.endDate.diff(p.startDate, 'days').days;

  const planDays = React.useMemo<PlanDay[]>(() => {
    console.log('useMemo planDays');
    return allDays(p.startDate, p.endDate);
  }, [p.startDate, p.endDate]);

  var divWidth = p.div.clientWidth;

  var dayWidth = divWidth / viewDaysCount;

  const showDays = dayWidth > 15;
  const showQuarter = !showDays;
  const showYear = dayWidth < 1;

  var yRule = Rule.create({
    year: showDays ? 0 : 20,
    quarter: showDays ? 0 : 20,
    months: 20,
    weeks: 20,
    weekDays: showDays ? 20 : 0,
    days: showDays ? 20 : 0,
    row: 50,
    margin: 17,
    wp: 16
  });

  React.useEffect(() => {
    p.div.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    return () => {
      p.div.removeEventListener("wheel", handleWheel);
    };
  }, []);

  var datePair = useUpdatedRef({ startDate: p.startDate, endDate: p.endDate });

  function handleWheel(e: WheelEvent) {
    if (!e.ctrlKey && !e.altKey)
      return;

    e.preventDefault();
    e.stopPropagation();

    var startDate = datePair.current.startDate;
    var endDate = datePair.current.endDate;

    let totalDays = endDate.diff(startDate, "days").days;

    if (e.deltaY < 0 && totalDays <= 30) // min view size is one month
      return;

    if (e.deltaY > 0 && (divWidth / totalDays) < 0.3) // reached max view size
      return;

    let ne = e/*.nativeEvent*/ as MouseEvent;

    let ratio = (ne.clientX - p.div.getBoundingClientRect().left) / divWidth;

    const inc = 1.2;

    let delta = 1 - (e.deltaY > 0 ? (1 / inc) : inc);

    p.setStartDate(a => a.plus({ days: - Math.round(totalDays * delta * ratio) }));
    p.setEndDate(a => a.plus({ days: Math.round(totalDays * delta * (1 - ratio)) }));
  }

  function posX(date: DateTime) {
    var clamp = DateTime.min(DateTime.max(p.startDate, date), p.endDate);

    return clamp.diff(p.startDate, "days").days * dayWidth;
  }

  function allDays(startDate: DateTime, endDate: DateTime): PlanDay[] {

    const numDays = endDate.diff(startDate, 'days').days;
    const days: Array<PlanDay> = [];
    for (let i = 0; i <= numDays; i++) {
      var d = startDate.plus({ day: i });
      days.push({
        isSaturday: d.weekday == 6,
        day: startDate.plus({ day: i }).toISODate()!,
        weekStart: d.startOf('week').toISODate()!,
        monthStart: d.startOf('month').toISODate()!,
        quarterStart: d.startOf('quarter').toISODate()!,
        yearStart: d.startOf('year').toISODate()!,
      });
    }
    return days;
  }

  //function handleMouseMove(e: React.MouseEvent<SVGElement, MouseEvent>) {
  //  e.preventDefault();
  //  e.stopPropagation();

  //  if (mouseIsDown) {
  //    setMouseIsMoved(true);

  //    var movedDays = Math.round(e.movementX / dayWidth);
  //    p.setStartDate(a => a.plus({ days: -movedDays }));
  //    p.setEndDate(a => a.plus({ days: -movedDays }));
  //  } else if (mouseIsMoved)
  //    setMouseIsMoved(false);
  //}

  //var mouseCursor = mouseIsMoved && mouseIsDown ? undefined : "pointer";
  var mouseCursor = "pointer";

  var currentDate: DateTime | undefined = DateTime.now();
  if (currentDate < p.startDate || currentDate > p.endDate)
    currentDate = undefined;
  var wpColor = 'green';
  var row = 0;
  console.log('== Chart refreshed');
  return (<svg xmlns="http://www.w3.org/2000/svg" ref={p.svgRef}
    width='100%'
    height={p.div.clientHeight}
    shapeRendering={'auto'}
    //onMouseDown={e => { e.preventDefault(); setMouseIsDown(true); setMouseIsMoved(false); }}
    //onMouseUp={e => { e.preventDefault(); setMouseIsDown(false); }}
    //onMouseMove={handleMouseMove}
    //onMouseLeave={e => { e.preventDefault(); setMouseIsDown(false); setMouseIsMoved(false); }}
    //cursor={mouseIsMoved && mouseIsDown ? "all-scroll" : undefined}
  >
    <rect width={divWidth} height={80} fill={HEADER_COLOR} />
    {/* year */}
    {showYear && <g>
      {planDays.groupBy(p => p.yearStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key);
        let yearWidth = dayWidth > 0.15 ? 40 : 25;
        let ignore = p.startDate.startOf('year').equals(date) && posX(p.startDate.endOf('year')) < yearWidth;
        return (!ignore && <g key={"year" + gr.key} className="animated-rect" >
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('year') + yRule.size('year') / 2 + 1)}
            dominantBaseline="middle"
          >{date.toFormat(dayWidth > 0.15 ? "yyyy" : "yy")}</text>
        </g>);
      })}
    </g>}
    {/* quarter */}
    {showQuarter && <g>
      {planDays.groupBy(p => p.quarterStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key);
        let quarterWidth = showYear ? 30 : 70;
        let ignore = p.startDate.startOf('quarter').equals(date) && posX(p.startDate.endOf('quarter')) < quarterWidth;
        return (!ignore && <g key={"quarter" + gr.key} className="animated-rect" >
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('quarter') + yRule.size('quarter') / 2 + 1)}
            dominantBaseline="middle"
            fontSize={showYear ? "12" : undefined}
          >{date.toFormat(showYear ? "Qq" : "yyyy Qq")}</text>
        </g>);
      })}
    </g>}
    {/* months */}
    {dayWidth > 0.4 && <g>
      {planDays.groupBy(p => p.monthStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key);
        let monthWidth = showDays ? 120 : dayWidth > 3 ? 90 : 30;
        let ignore = p.startDate.startOf('month').equals(date) && posX(p.startDate.endOf('month')) < monthWidth;
        return (!ignore && <g key={"month" + gr.key} className="animated-rect" >
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('months') + yRule.size('months') / 2 + 1)}
            dominantBaseline="middle"
            fontSize={showYear ? "8" : showQuarter ? "12" : undefined}
          >{date.toFormat(showDays ? "MMMM yyyy" : dayWidth > 3 ? "MMMM" : "MM")}</text>
        </g>);
      })}
    </g>}
    {/* week numbers */}
    {dayWidth > 6 && <g>
      {planDays.groupBy(p => p.weekStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key);
        let ignore = p.startDate.startOf('week').equals(date) && posX(p.startDate.endOf('week')) < 45;

        return (!ignore && <g key={"week" + gr.key} className="animated-rect" >
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('weeks') + yRule.size('weeks') / 2 + 1)}
            dominantBaseline="middle"
            fontSize={showQuarter ? '10' : '12'}
            fill={showQuarter ? WEEK_DAY : undefined}
          >KW{date.weekNumber}</text>
        </g>);
      })}
    </g>}
    {/* week days*/}
    {showDays && <g>
      {planDays.map((di, i) => {
        let date = DateTime.fromISO(di.day);

        return (<g key={"weekday" + di.day} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('weekDays') + yRule.size('weekDays') / 2 + 1)}
            dominantBaseline="middle"
            fontSize='8'
            fill={WEEK_DAY}
          >{date.weekdayShort?.substring(0, 2)}</text>
        </g>);
      })}
    </g>}

    {/*days*/}
    {showDays && <g>
      {planDays.map((di, i) => {
        let date = DateTime.fromISO(di.day);

        return (<g key={"day" + di.day} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('days') + yRule.size('days') / 2 + 1)}
            dominantBaseline="middle"
            fontSize='8'
            fill={WEEK_DAY}
          >{date.day}</text>
        </g>);
      })}
    </g>}

    {/* workPackages  */}
    <g>
      {p.nodes.filter(wpi => wpi.node.parent == null || p.expandedNodes.contains(Number(wpi.node.parent.id))).map((wpi, j) => {
        var wp = wpi.node;
        let wpStartY = yRule.start('row') + (row * 50);
        row++;

        if (!wp.startDate || !wp.endDate)
          return (
            <g key={"wp" + (wp.id ?? wp.temporalId)} transform={translate(0, wpStartY)} className="animated-rect">
              <line x1={0} y1={yRule.size('row')} x2={divWidth} y2={yRule.size('row')} strokeWidth={1} stroke={LINE_COLOR} />
            </g>
          );

        let sDate = DateTime.fromISO(wp.startDate);
        let eDate = DateTime.fromISO(wp.endDate);
        let wpStartX = posX(sDate);
        let wpEndX = posX(eDate);
        let wpWidth = wpEndX - wpStartX;

        return (
          <g key={"wp" + (wp.id ?? wp.temporalId)} transform={translate(0, wpStartY)} className="animated-rect">
            <line x1={0} y1={yRule.size('row')} x2={divWidth} y2={yRule.size('row')} stroke={LINE_COLOR} />
            <g transform={translate(wpStartX, yRule.size('margin'))} onClick={e => {
              Navigator.view(wp).then(a => p.onRefresh());
            }}>
              {wp.progress < 1 && <rect
                className="animated-rect"
                transform={translate(0, 0)}
                width={wpWidth}
                height={yRule.size('wp')}
                strokeWidth="1"
                fill={WP_DEFAULT}
                cursor={mouseCursor}
                rx={3}
              />}
              {wp.progress < 1 && wpWidth > 4 && <StartRoundedRect width={wp.progress * wpWidth} height={yRule.size('wp')} />}
              {wp.progress == 1 && <rect
                className="animated-rect"
                transform={translate(0, 0)}
                width={wpWidth * wp.progress}
                height={yRule.size('wp')}
                strokeWidth="1"
                fill={WP_DONE}
                cursor={mouseCursor}
                rx={3}
              />}
            </g>
          </g>);
      })}

    </g>
    {currentDate && <g transform={translate(posX(currentDate), 0)}>
      <line x1={0} y1={0} x2={0} y2={p.div.clientHeight} strokeDasharray="5" stroke='red' />
      <path d='M 0 0 H 12 L 8 4 L 12 9 H 0 Z' fill='red' />
    </g>}
  </svg>
  );
}

function StartRoundedRect({ width, height }: { width: number, height: number }): React.ReactNode {
  if (width <= 0)
    return null;
  var finalWidth = width <= 3 ? 0 : width - 3;
  return <path d={`M0,3 q0,-3 3,-3 h${finalWidth} v${height} h-${finalWidth} q-3,0 -3,-3 v-${height - 6} z`} fill={WP_DONE} />
}

function addWorkingDays(date: string, daysToAdd: number) {
  let currentDate = DateTime.fromISO(date);
  let addedDays = 0;

  while (addedDays < daysToAdd) {
    currentDate = currentDate.plus({ days: 1 });
    if (currentDate.weekday < 6) { // Weekday (Monday-Friday)
      addedDays++;
    }
  }
  return currentDate.toISODate();
}

function workingDaysBetween(start : string | null, end: string | null) {
  if (!start || !end)
    return;
  let startDate = DateTime.fromISO(start);
  const endDate = DateTime.fromISO(end);
  let workingDays = 0;

  while (startDate < endDate) {
    if (startDate.weekday < 6) { // Weekday (Monday-Friday)
      workingDays++;
    }
    startDate = startDate.plus({ days: 1 });
  }
  return workingDays;
}
