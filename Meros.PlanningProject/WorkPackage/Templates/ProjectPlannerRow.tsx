import { Lite, is, toLite, EntityControlMessage, JavascriptMessage, OperationMessage, getToString, SearchMessage } from '@framework/Signum.Entities';
import { TypeContext } from '@framework/TypeContext';
import * as React from 'react';
import { useEffect } from 'react';
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { KeyNames } from '@framework/Components';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { classes, DomUtils } from '@framework/Globals';
import { useForceUpdate } from '@framework/Hooks';
import { FontAwesomeIcon, AutoLine, EntityCombo, DateTimeLine, EntityStrip } from '@framework/Lines';
import { Navigator } from '@framework/Navigator';
import { Operations } from '@framework/Operations';
import { PSCMoveTo, PSCMessage } from '../../PSC/Meros.PlanningProject.PSC';
import { PSCClient, isLockedByUser, isReadOnly, errorMsg } from '../../PSC/PSCClient';
import { ProjectWorkPackageEntity, PlannerView, WPMoveModel, ProjectWorkPackageOperation, WorkPackageMessage } from '../Meros.PlanningProject.WorkPackage';
import { NodeInfo, WPInfo, ManualDateError, roundUpToNearestHalf } from './ProjectPlannerPage';
import { DateTime } from 'luxon'
import MessageModal from '@framework/Modals/MessageModal';
import { CollectionMessage } from '@framework/Signum.External';
import { PLAN_LINE_COLOR, PLAN_ROW_EDITING, PLAN_ROW_READONLY, PLAN_TEXT_READONLY } from './ProjectPlannerChart';
import { PlanningRoleEntity } from '../../Base/Meros.PlanningProject.Base';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import './ProjectPlanner.css';
import { ValidationMessage } from '@framework/Signum.Entities.Validation';
import { filterOperations } from '@framework/FindOptions';
import { LinkButton } from '@framework/Basics/LinkButton';
import { Constructor } from '@framework/Constructor';
import Milestone from '../../../Meros.Protocol/Templates/Milestone';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol';

type DraggedPosition = "Top" | "Bottom" | "Center";
type DraggedError = "Error" | "Ok";

export interface DraggedOverInfo {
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


export function ProjectPlannerRow(p: {
  wpTreeHandle: WPTreeHandle;
  hasWriteAccess: boolean;
  node: ProjectWorkPackageEntity;
  nodes: NodeInfo[];
  focusedNode?: Lite<ProjectWorkPackageEntity>;
  onFocus: (n: ProjectWorkPackageEntity) => void;
  onSaveAndRemoveLock: (n: NodeInfo) => void;
  connections: PSCClient.PSCConnection[];
  isInfoExpanded: boolean;
  expandedNodes: number[];
  setExpanded: (node: ProjectWorkPackageEntity) => void;
  wpInfoMap: Map<string | number, WPInfo> | null;
  viewMode: PlannerView;
  project: Lite<ProjectEntity>;
  onReload: () => void
}): React.JSX.Element {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const children = p.nodes.filter(n => is(n.node.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || node.isNew);

  const [isClickInside, setIsClickInside] = React.useState(false);
  const rowDiv = React.useRef<HTMLDivElement>(null);
  const [disableAutoFocus, setDisableAutoFocus] = React.useState(node.milestone != null);
  const [duration, setDuration] = React.useState<number | string>(workingDaysBetween(node.startDate, node.endDate) ?? '');

  const buttonFontSize = 16;

  useEffect(() => {
    var nd = workingDaysBetween(node.startDate, node.endDate) ?? '';
    setDuration(nd);
    if (typeof nd == 'number' && node.effectiveDuration != nd) {
      node.effectiveDuration = nd;
      node.modified = true;
    }
  }, [node.startDate, node.endDate]);
  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
  var isExpanded = node.id && p.expandedNodes.contains(Number(node.id));
  var nodeInfo = p.nodes.single(n => is(n.node, node));
  var index = p.nodes.indexOf(nodeInfo);
  var infoIsReadOnly = ctx.readOnly || children.length > 0 ? true : undefined;
  const wpInfo = node.isNew ? undefined : p.wpInfoMap?.get(node.id!);
  var rowBG = !node.isNew && editMode ? PLAN_ROW_EDITING : ctx.readOnly ? PLAN_ROW_READONLY : undefined;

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
    var margin = Math.min(20, rect.height / 4);

    const height = rect.height;
    const offsetY = pageY - rect.top;

    if (offsetY < margin)
      return "Top";
    if (offsetY > height - margin)
      return "Bottom";
    return "Center";
  }

  function getError(position: DraggedPosition): DraggedError {
    var dragging = p.wpTreeHandle.draggedNode;
    var over = p.wpTreeHandle.draggedOver?.node;

    if (is(dragging, over))
      return 'Error';

    if (over?.isNew && (position == 'Bottom' || position == 'Center'))
      return 'Error';

    if (dragging && over && !over.isNew && over.routeId!.startsWith(dragging.routeId!))
      return 'Error';

    // Cannot drop as child on a milestone
    if (position == 'Center' && over?.milestone != null)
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

    var model = over.position == 'Center' 
      ? WPMoveModel.New({ sibling: toLite(over.node, over.node.isNew), moveTo: PSCMoveTo.value('Child') })
      : WPMoveModel.New({ sibling: toLite(over.node, over.node.isNew), moveTo: over.position == 'Top' ? PSCMoveTo.value('Before') : PSCMoveTo.value('After') });
    
    Operations.API.executeLite(toLite(dragged), ProjectWorkPackageOperation.Move, model).then(() => p.onReload());
  }

  function draggingStyle(): React.CSSProperties | undefined {
    var over = p.wpTreeHandle.draggedOver;
    if (!over || !is(over.node, p.node))
      return;

    var borderStyle = `8px solid ${over.error == 'Error' ? 'var(--bs-danger)' : 'lightgray'}`;
    var bgStyle = `rgba(${over.error == 'Error' ? '220, 53, 69' : '211, 211, 211'}, 0.2)`;

    if (over.position == 'Top')
      return { borderTop: borderStyle };
    if (over.position == 'Bottom')
      return { borderBottom: borderStyle };
    if (over.position == 'Center')
      return { backgroundColor: bgStyle };
      
    return undefined;
  }

  function isNodeVisible(ni: NodeInfo): boolean {
    let par = ni.node.parent;
    while (par != null) {
      if (!p.expandedNodes.contains(Number(par.id)))
        return false;
      par = p.nodes.singleOrNull(n => is(n.node, par))?.node.parent ?? null;
    }
    return true;
  }

  function getNextVisibleNode(fromIndex: number): NodeInfo | undefined {
    for (let i = fromIndex + 1; i < p.nodes.length; i++) {
      const ni = p.nodes[i];
      if (isNodeVisible(ni))
        return ni;
    }
    return undefined;
  }

  function focusRowAndTitle(next: NodeInfo) {
    p.onFocus(next.node);

    const id = next.node.id;
    if (id == null)
      return;

    requestAnimationFrame(() => {
      const row = document.querySelector(`div.wp-row[data-psc-id='${id}']`) as HTMLElement | null;
      if (!row)
        return;

      const input = row.querySelector("input:not([type='hidden']), textarea") as (HTMLInputElement | HTMLTextAreaElement | null);
      if (!input)
        return;

      input.focus();
      (input as HTMLInputElement).select?.();
    });
  }

  async function createSibling(afterIndex: number): Promise<void> {
    setDisableAutoFocus(true);
    const newSibling = await Constructor.construct<ProjectWorkPackageEntity>(ProjectWorkPackageEntity, { projectPlan: node.projectPlan, parent: node.parent } as any);
    if (!newSibling) {
      setDisableAutoFocus(false);
      return;
    }

    p.nodes.insertAt(afterIndex, { node: newSibling, source: toLite(node, node.isNew), level: nodeInfo.level, newMode: 'sibling', localIndex: afterIndex } as any);
    p.onFocus(newSibling);
    setDisableAutoFocus(false);
  }

  async function createChild(insertIndex: number): Promise<void> {
    setDisableAutoFocus(true);
    const child = await Constructor.construct<ProjectWorkPackageEntity>(ProjectWorkPackageEntity, { projectPlan: node.projectPlan, parent: toLite(node) } as any);
    if (!child) {
      setDisableAutoFocus(false);
      return;
    }

    p.nodes.insertAt(insertIndex, { node: child, source: toLite(node), level: nodeInfo.level + 1, newMode: 'child', localIndex: insertIndex } as any);
    p.onFocus(child);
    setDisableAutoFocus(false);
  }

  function handleEnterNavigation(currentIndex: number, currentTarget?: HTMLElement, options?: { ctrlKey?: boolean }) {
    currentTarget?.blur?.();

    if (options?.ctrlKey && (!node.isNew || nodeInfo.source != null)) {
      setIsClickInside(true);
      void createSibling(currentIndex + 1);
      return;
    }

    var nextVisible = getNextVisibleNode(currentIndex);
    if (nextVisible) {
      focusRowAndTitle(nextVisible);
      return;
    }

    if (node.isNew && nodeInfo.newMode == null) {
      p.onSaveAndRemoveLock(nodeInfo);
      return;
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      {focusedUsers.length > 0 && <div style={{ position: 'absolute', top: -14, right: 0 }}>
        <div className='d-flex align-items-center'>
          {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)}
        </div>
      </div>}
      <div ref={rowDiv} className={classes('row wp-row m-0', editMode ? 'editing' : undefined)}
        tabIndex={0}
        style={{
          minHeight: 50,
          borderBottom: `1px solid ${PLAN_LINE_COLOR}`,
          backgroundColor: rowBG,
          flexGrow: 1,
          alignItems: 'center',
          ...draggingStyle()
        }}

        {...{ 'data-psc-id': node.id }}

        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDrop={handleDrop}

        onMouseDown={e => setIsClickInside(Boolean(rowDiv.current?.contains(e.target as Node)))}
        onMouseLeave={e => setIsClickInside(false)}

        onBlur={e => {
          var targetRow = DomUtils.closest(e.relatedTarget as HTMLElement, "div.wp-row");
          var isModal = DomUtils.closest(e.relatedTarget as HTMLElement, ".modal");

          if (!isClickInside && (targetRow == null || targetRow.dataset.pscId != node.id)) {
            p.onSaveAndRemoveLock(nodeInfo);
          }

          if (!isModal && targetRow) {
            setDisableAutoFocus(false);
          }

        }}

        onClick={e => {
          p.onFocus(ctx.value);
        }}

        onFocus={e => {
          setDisableAutoFocus(true);
          p.onFocus(ctx.value);
        }}

        onKeyDown={e => {
          if (e.key == KeyNames.enter) {
            e.preventDefault();
            e.stopPropagation();
            handleEnterNavigation(index, e.currentTarget, { ctrlKey: e.ctrlKey });
          }
        }}
      >
        <div className={classes('d-flex align-items-center', p.isInfoExpanded ? 'col-sm-3' : 'col-sm-9')}>
          <LinkButton
            title={isExpanded ? WorkPackageMessage.Collapse.niceToString() : WorkPackageMessage.Expand.niceToString()}
            style={{ marginLeft: (nodeInfo.level - 1) * 20, visibility: node.isNew || !hasChild ? 'hidden' : undefined, color: 'var(--bs-body-color)' }}
            onClick={e => {
              p.setExpanded(node);
            }}><FontAwesomeIcon aria-hidden={true} icon={isExpanded ? "chevron-down" : "chevron-right"} fontSize={12} /></LinkButton>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            padding: !(ctx.readOnly || ctx.value.error || node.modified || editMode) ? 4 : 2,
            boxSizing: 'border-box',
            cursor: ctx.readOnly ? 'not-allowed' : undefined,
            flexGrow: 1,
          }}>
            <div className='mx-1' style={{
              backgroundColor: ctx.readOnly ? PLAN_ROW_READONLY : undefined,
              color: ctx.readOnly ? PLAN_TEXT_READONLY : undefined,
            }}>
              <small>{node.routeId!}</small>
            </div>
            <div style={{ flexGrow: 1, marginRight: 5 }}>
              
              <AutoFocus disabled={disableAutoFocus || !is(node, p.focusedNode)}>
                <AutoLine ctx={ctx.subCtx(g => g.title)}
                  extraButtonsBefore={() => <span style={{
                    fontSize: '1rem', alignContent: 'center', marginRight: 3,
                    color:node.error ? "red" : node.startDate && node.startDate == node.endDate ? 'orange' : 'green',
                  }}><FontAwesomeIcon
                    icon={node.error ? "exclamation-triangle" : node.startDate && node.startDate == node.endDate ? 'route' : 'layer-group'}
                    title={node.error ? Object.entries(node.error)
                      .map(([key, value]) => `${key}: ${value}`)
                      .join("\n") : node.startDate && node.startDate == node.endDate ? MilestoneEntity.niceName() : ProjectWorkPackageEntity.niceName() }
                  /></span>}
                  readOnly={node.milestone ? true : undefined}
                  onChange={forceUpdate}
                  placeholderLabels
                  valueHtmlAttributes={{
                    title: ctx.value.title,
                    style: {
                      cursor: ctx.readOnly ? 'not-allowed' : undefined,
                      color: ctx.readOnly ? PLAN_TEXT_READONLY : undefined,
                      border: node.saving == 'error' ? '1px solid red' : 0,
                      backgroundColor: rowBG
                    },
                    onKeyDown: key => {
                      if (key.key == KeyNames.esc && nodeInfo.newMode != null) {
                        key.preventDefault();
                        key.stopPropagation();
                        var sn = p.nodes.single(n => is(n.node, nodeInfo.source));
                        p.nodes.remove(nodeInfo);
                        p.onFocus(sn.node);
                      }
                      else if (key.key == KeyNames.enter) {
                        key.preventDefault();
                        key.stopPropagation();

                        handleEnterNavigation(index, key.currentTarget as any, { ctrlKey: key.ctrlKey });
                      }
                    }
                  }} />
              </AutoFocus>
              <span
                data-wp-focus-target="true"
                tabIndex={-1}
                style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', outline: 'none' }}
              />
            </div>
          </div>
        </div>

        <div className={classes('d-flex align-items-center p-0 wp-row-info', p.isInfoExpanded ? 'col-sm-9' : 'col-sm-3')}>
          <div className="d-flex p-0" style={{ flexGrow: 1 }}>
            {p.isInfoExpanded && (p.viewMode == 'Manual' || p.viewMode == 'Baseline') && <div className="d-flex p-0">
              <DateInput ctx={ctx.subCtx(wp => wp.startDate)}
                onChange={() => {
                  if (node.startDate && node.endDate) {
                    node.endDate = addWorkingDays(node.startDate, node.effectiveDuration);
                    forceUpdate();
                  }
                  forceUpdate();
                }} readOnly={infoIsReadOnly || node.milestone != null} errors={wpInfo ? wpInfo.errors.filter(e => e.source == 'Start') : []}
                rowBackgroundColor={rowBG}
              />
              <Divider marginTop={9} />
              <DateInput
                ctx={ctx.subCtx(wp => wp.endDate)}
                minDate={node.startDate}
                onChange={forceUpdate}
                readOnly={infoIsReadOnly || node.milestone != null}
                errors={wpInfo ? wpInfo.errors.filter(e => e.source == 'End') : []}
                rowBackgroundColor={rowBG}
              />
              <Divider marginTop={9} />
              <Duration readOnly={infoIsReadOnly || node.milestone != null} ctx={ctx} setDuration={setDuration} refresh={forceUpdate} duration={duration} rowBackgroundColor={rowBG} />
              <Divider marginTop={9} />
            </div>}
            {p.isInfoExpanded && p.viewMode == 'Effort' && <div className="d-flex p-0">
              <EntityCombo ctx={ctx.subCtx(wp => wp.assignedTo)}
                findOptions={{
                  queryName: PlanningRoleEntity,
                  filterOptions: [{ token: PlanningRoleEntity.token(pr => pr.project), value: p.project }]
                }}
                selectHtmlAttributes={{
                  style: {
                    minWidth: 150,
                    border: 0,
                    cursor: infoIsReadOnly ? 'not-allowed' : undefined,
                    backgroundColor: rowBG,
                    color: infoIsReadOnly ? PLAN_TEXT_READONLY : undefined,
                  }
                }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly}
              />
              <Divider marginTop={9} />
              <AutoLine ctx={ctx.subCtx(wp => wp.minimumEffort)} unit={''}
                onChange={e => {
                  if (!ctx.value.minimumEffort)
                    return;
                  ctx.value.minimumEffort = roundUpToNearestHalf(ctx.value.minimumEffort!);
                }}
                valueHtmlAttributes={{
                  style: {
                    width: 50,
                    border: 0,
                    cursor: infoIsReadOnly ? 'not-allowed' : undefined,
                    backgroundColor: rowBG,
                    color: infoIsReadOnly ? PLAN_TEXT_READONLY : undefined,
                  },
                }}
                readOnly={infoIsReadOnly || node.milestone != null} readonlyAsPlainText={infoIsReadOnly}
              />
              <Divider marginTop={9} />
              <AutoLine ctx={ctx.subCtx(wp => wp.riskDrivenEffort)} unit={''}
                onChange={e => {
                  if (!ctx.value.riskDrivenEffort)
                    return;
                  ctx.value.riskDrivenEffort = roundUpToNearestHalf(ctx.value.riskDrivenEffort!);
                }}
                valueHtmlAttributes={{
                  style: {
                    width: 50,
                    border: 0,
                    cursor: infoIsReadOnly ? 'not-allowed' : undefined,
                    backgroundColor: rowBG,
                    color: infoIsReadOnly ? PLAN_TEXT_READONLY : undefined,
                  }
                }}
                readOnly={infoIsReadOnly || node.milestone != null} readonlyAsPlainText={infoIsReadOnly}
              />
              <Divider marginTop={9} />
            </div>}
            <div className={classes("d-flex p-0 align-items-center")} style={{ flexGrow: 1 }}>
              {(p.viewMode == 'Manual' || p.viewMode == 'Baseline') && <AutoLine ctx={ctx.subCtx(wp => wp.progress)}
                formGroupHtmlAttributes={{ style: { maxWidth: 50 } }}
                valueHtmlAttributes={{
                  className: 'px-0', style: {
                    border: 0,
                    backgroundColor: rowBG,
                    cursor: infoIsReadOnly ? 'not-allowed' : undefined,
                    color: infoIsReadOnly ? PLAN_TEXT_READONLY : undefined,
                  }
                }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly} />
              }
              {p.viewMode == PlannerView.value('Effort') && <AutoLine ctx={ctx.subCtx(wp => wp.plannedEffort)} unit={''}
                valueHtmlAttributes={{
                  style: {
                    width: 50,
                    border: 0,
                    cursor: 'not-allowed',
                    color: PLAN_TEXT_READONLY,
                    backgroundColor: rowBG ?? PLAN_ROW_READONLY
                  }
                }} readOnly={true} readonlyAsPlainText={infoIsReadOnly} />
              }
              {p.isInfoExpanded && <Divider />}
              {p.isInfoExpanded && <EntityStrip ctx={ctx.subCtx(wp => wp.prerequisites)} find={false} move={false}
                onChange={async e => {
                  if (ctx.value.prerequisites.length > 0) {
                    var list = getAffectedNodes(node, p.nodes);
                    var res = await MessageModal.show({
                      title: WorkPackageMessage.UpdateCalculation.niceToString(),
                      message: WorkPackageMessage.TheseNodesWillBeAffected0DoYouWantToUpdateTheirDatesAutomatically.niceToString(list.orderBy(l => l.routeId!).map(n => n.routeId!).join(CollectionMessage.And.niceToString())),
                      buttons: 'yes_no'
                    });
                    if (res == 'yes') {
                      var pre = ctx.value.prerequisites;
                      var maxEndDate = p.nodes.filter(n => pre.some(pr => is(pr.element, n.node))).max(n => n.node.endDate);

                      if (maxEndDate) {
                        node.startDate = maxEndDate;
                        if (node.effectiveDuration)
                          node.endDate = addWorkingDays(node.startDate, node.effectiveDuration); 
                        forceUpdate();
                      }
                    }
                  }
                }}
                inputAttributes={{
                  className: 'px-0 form-control-sm',
                  title: ProjectWorkPackageEntity.nicePropertyName(wp => wp.prerequisites),
                  style: {
                    borderWidth: 0,
                    backgroundColor: rowBG,
                    cursor: ctx.readOnly ? 'not-allowed' : undefined,
                    color: ctx.readOnly ? PLAN_TEXT_READONLY : undefined,
                  }
                }}
                onRenderItem={i => {
                  var match = getToString(i).match(/^(\d+(?:\.\d+)*\.?)\s+/);
                  return <span>{match ? match[1] : ''}</span>
                }}

                onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectWorkPackageEntity,
                  orderOptions: [{ token: ProjectWorkPackageEntity.token(wp => wp.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectWorkPackageEntity.token(wp => wp.projectPlan), value: ctx.value.projectPlan, frozen: true },
                    ctx.value.isNew ? undefined : { token: ProjectWorkPackageEntity.token(wp => wp.entity).expression("Children").notAny(), value: ctx.value, frozen: true },
                    ctx.value.isNew ? undefined : { token: ProjectWorkPackageEntity.token(wp => wp.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                    { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }}
              />}

              {<div className='d-flex row-actions ms-auto' style={{ visibility: ctx.readOnly || ctx.value.isNew ? 'hidden' : undefined }}>
                <div style={{ opacity: ctx.value.modified ? 0.2 : 1 }}>
                  <div
                    draggable={!node.isNew}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    style={{ cursor: 'move' }}
                  ><FontAwesomeIcon fontSize={buttonFontSize} icon="arrows-up-down-left-right" title={EntityControlMessage.Move.niceToString()} /></div>
                </div>
                <div className='ms-1 text-center'>
                  <LinkButton className='' title={WorkPackageMessage.OpenDetailView.niceToString()}
                    onClick={e => {
                      setDisableAutoFocus(true);
                      Navigator.view(node).then(a => {
                        setDisableAutoFocus(false);
                      });
                    }}>
                    <FontAwesomeIcon aria-hidden={true} fontSize={buttonFontSize} icon={"arrow-up-right-from-square"} color='var(--bs-body-color)' />
                  </LinkButton>
                </div>
                {node.milestone == null && <div className='ms-1 text-center'>
                  <LinkButton className='' title={PSCMessage.AddChild.niceToString()} onClick={async e => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsClickInside(true);

                    if (!isExpanded)
                      p.setExpanded(node);
                    var lastChild = p.nodes.filter(n => is(n.node.parent, node)).orderBy(n => n.node.routeId).lastOrNull();
                    var newChildIndex = (lastChild ? p.nodes.indexOf(lastChild) : index) + 1;
                    await createChild(newChildIndex);
                  }}><FontAwesomeIcon aria-hidden={true} fontSize={buttonFontSize} icon={"diagram-subtask"} color='var(--bs-body-color)' />
                  </LinkButton>
                </div>}
                <div className='ms-1 text-center'>
                  <LinkButton className='' title={PSCMessage.InsertSibling.niceToString()} onClick={async e => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsClickInside(true);
                    await createSibling(index + 1);
                  }}><FontAwesomeIcon aria-hidden={true} fontSize={buttonFontSize} icon={"diagram-next"} color='var(--bs-body-color)' />
                  </LinkButton>
                </div>
                <div className='ms-1 text-center'>
                  <LinkButton className='' title={EntityControlMessage.Remove.niceToString()}
                    onClick={e => handleDelete(e, node, ProjectWorkPackageOperation.Delete.key, p.connections, p.nodes.map(n => n.node))}>
                    <FontAwesomeIcon aria-hidden={true} fontSize={buttonFontSize} icon={"trash-can"} color='var(--bs-body-color)' />
                  </LinkButton>
                </div>
              </div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DateInputProps {
  ctx: TypeContext<string | null>;
  onChange: () => void;
  errors: ManualDateError[];
  rowBackgroundColor: string | undefined;
  readOnly?: boolean;
  minDate?: string | null;
  maxDate?: string | null;
}

function Divider({ marginTop, marginRight }: { marginTop?: number, marginRight?: number}) {
  return <div className='mx-1' style={{ height: 14, borderLeft: `2px solid #b9babb`, marginTop: marginTop, marginRight: marginRight }}></div>;
}

export function DateInput({ ctx, onChange, readOnly, errors, minDate, maxDate, rowBackgroundColor }: DateInputProps): React.JSX.Element {
  const format = 'yyyy-MM-dd';
  const [date, setDate] = React.useState(ctx.value ? DateTime.fromISO(ctx.value, { zone: 'utc' }).toFormat(format) : '');
  const originalDate = React.useMemo(() => ctx.value ? DateTime.fromISO(ctx.value, {zone: 'utc'}) : undefined, []);
  const [dateError, setDateError] = React.useState('');

  React.useEffect(() => {
    setDate(ctx.value ? DateTime.fromISO(ctx.value, { zone: 'utc' }).toFormat(format) : '');
  }, [ctx.value]);

  React.useEffect(() => {
    if (date) {
      var d = DateTime.fromFormat(date, format, { zone: 'utc' });
      var mind = DateTime.fromISO(minDate ?? '2000-01-03', { zone: 'utc' }).startOf('day');
      var maxd = DateTime.fromISO(maxDate ?? '3000-12-31', { zone: 'utc' }).startOf('day');
      if (!d.isValid || d.weekday > 5)
        setDateError(`${WorkPackageMessage.DateIsInvalid.niceToString()} ${!d.isValid ? '' : ': ' + d.toFormat('DDDD')}`);
      else if (mind && d.startOf('day') < mind)
        setDateError(ValidationMessage._0ShouldBeGreaterThanOrEqual1.niceToString(d.toFormat('DDDD'), mind.toFormat('DDDD')))
      else if (maxd && maxd < d.startOf('day'))
        setDateError(ValidationMessage._0ShouldBeLessThanOrEqual1.niceToString(d.toFormat('DDDD'), maxd.toFormat('DDDD')))
      else
        setDateError('');
    }
    else
      setDateError('');
  }, [date]);

  return (<input className='form-control form-control-sm p-0' type='date'
    readOnly={readOnly}
    disabled={readOnly}
    onChange={e => {
      setDate(e.target.value);
    }}

    onBlur={e => {
      if (!e.target.value)
        return;

      if (dateError) {
        e.preventDefault();
        e.target.focus();
        return;
      }
      let newDate = DateTime.fromFormat(date, format, { zone: 'utc' });

      if (originalDate)
        newDate = newDate.set({ hour: originalDate.hour, minute: originalDate.minute });
      ctx.value = newDate.toISO()!;
      onChange();
    }}
    value={date}
    title={dateError + '\n' + errors.map(e => e.message).join('\n')}
    style={{
      backgroundColor: rowBackgroundColor ?? (readOnly ? 'var(--bs-secondary-bg)' : undefined),
      color: dateError || errors.some(e => e.type == 'Error') ? 'var(--bs-danger)' : errors.some(e => e.type == 'Warning') ? 'var(--bs-warning)' : readOnly ? PLAN_TEXT_READONLY : undefined,
      border: 0,
      cursor: readOnly ? 'not-allowed' : undefined,
      height: 31,
      width: 115
    }}
  />
  );
}

export function Duration({ readOnly, ctx, setDuration, refresh, duration, rowBackgroundColor }: { readOnly: boolean | undefined, ctx: TypeContext<ProjectWorkPackageEntity>, setDuration: React.Dispatch<React.SetStateAction<string | number>>, refresh: () => void, duration: string | number, rowBackgroundColor: string | undefined }): React.JSX.Element {
  return <div className="d-flex align-items-center me-1" style={{ minWidth: 50, maxWidth: 50}}>
    <input className='form-control form-control-sm p-0 planner-duration'
      type='number'
      step="0.01"
      readOnly={readOnly}
      disabled={readOnly}
      onChange={e => {
        const input = e.currentTarget;
        var value = parseFloat(input.value);
        if (isNaN(value) || !ctx.value.startDate) {
          setDuration('')
          input.value = ''
          ctx.value.endDate = ''
          ctx.value.effectiveDuration = 0
        }
        else {
          if (value == 0)
            value = 1;
          setDuration(value);
          ctx.value.endDate = addWorkingDays(ctx.value.startDate, value)
          ctx.value.effectiveDuration = value;
        }
        ctx.value.modified = true
        refresh();
      }}
      value={duration}
      style={{
        border: 0, height: 31,
        backgroundColor: rowBackgroundColor ?? (readOnly ? 'var(--bs-secondary-bg)' : undefined),
        color: readOnly ? PLAN_TEXT_READONLY : undefined,
        cursor: readOnly ? 'not-allowed' : undefined,
      }}
    />

    <small style={{
      color: readOnly ? PLAN_TEXT_READONLY : undefined,
      cursor: readOnly ? 'not-allowed' : undefined,
    } }>{WorkPackageMessage.Days.niceToString()[0]}</small>
  </div>
}

export async function handleDelete(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>, node: ProjectWorkPackageEntity, operationKey: string, connections: PSCClient.PSCConnection[] | null, nodes: ProjectWorkPackageEntity[]): Promise<void> {
  e.preventDefault();
  var locked = connections!.flatMap(c => c.locked);
  var lockedChilds = nodes.filter(n => !n.isNew && !is(n, toLite(node)) && locked.some(l => is(l, toLite(n))) && n.routeId!.startsWith(node.routeId!));
  if (lockedChilds.length > 0) {
    await MessageModal.show({
      title: JavascriptMessage.error.niceToString(),
      message: PSCMessage.YouCanNotDeleteThisNodeBecauseSomeChildOfThisNodeAreLockedByOtherUsersLockedNodeRouteIdAre0.niceToString().formatHtml(<div>{lockedChilds.map(c => <strong style={{ color: 'var(--bs-danger)' }} > {getToString(c)}</strong >).joinCommaHtml(CollectionMessage.And.niceToString())}</div>),
      buttons: "ok",
      icon: "error",
      style: "error",
    });
    return;
  }
  var deleteing = nodes.filter(n => n.routeId?.startsWith(node.routeId!)).map(n => toLite(n));
  var isPrerequisite = nodes.flatMap(n => n.prerequisites).some(p => deleteing.some(d => is(p.element, d)));

  var result = await MessageModal.show({
    title: OperationMessage.Confirm.niceToString(),
    message: isPrerequisite ? WorkPackageMessage.TheWorkPackage0IsUsedAsPrerequisitePleaseConfirmYouWantToDeleteItWithAllItsChildrenAndRemoveFromPrerequisitesList.niceToString().formatHtml(<strong style={{ color: 'var(--bs-danger)' }}>{getToString(node)}</strong>) :
      WorkPackageMessage.PleaseConfirmYouWantToDeleteWorkPackage0WithAllChildren.niceToString().formatHtml(<strong style={{ color: 'var(--bs-danger)' }}>{getToString(node)}</strong>),
    buttons: "yes_no",
    icon: "warning",
    style: "warning",
  });

  if (result == 'yes') {
    Operations.API.deleteLite(toLite(node), operationKey).then(() => {
      Operations.notifySuccess();
    });
  }
}

export function addWorkingDays(date: string, daysToAdd: number): string | null {
  let currentDate = DateTime.fromISO(date, { zone: 'utc' });
  let addedDays = 0;

  while (addedDays < daysToAdd) {
    currentDate = currentDate.plus({ days: Math.min(1, daysToAdd - addedDays) });
    if (currentDate.weekday < 6) { // Weekday (Monday-Friday)
      addedDays++;
    }
  }
  return currentDate.toISO();
}

export function workingDaysBetween(start: string | null, end: string | null): number | undefined {
  if (!start || !end)
    return;

  let startDate = DateTime.fromISO(start, {zone: 'utc'});
  const endDate = DateTime.fromISO(end, { zone: 'utc' });
  let workingDays = 0;

  while (startDate < endDate) {
    var step = Math.min(1, endDate.diff(startDate, 'days').days);
    if (startDate.weekday < 6) { // Weekday (Monday-Friday)
      workingDays += step;
    }
    startDate = startDate.plus({ days: 1 });
  }
  return roundUpToNearestHalf(workingDays);
}



function getAffectedNodes(node: ProjectWorkPackageEntity, nodes: NodeInfo[]): ProjectWorkPackageEntity[] {
  var result: ProjectWorkPackageEntity[] = [];

  var wpMap = nodes.filter(n => !n.node.isNew).toMap(n => n.node.id!, n => n.node!);
  var childrenMap = nodes.filter(n => !n.node.isNew).filter(n => n.node.parent != null).map(n => n.node).groupBy(n => n.parent!.id!).toMap(gr => gr.key, gr => gr.elements);
  var successorMap = nodes.filter(n => !n.node.isNew).flatMap(n => n.node.prerequisites.map(a => ({ predecessor: a.element.id!, successor: n.node.id! }))).groupBy(a => a.predecessor).toMap(gr => gr.key, gr => gr.elements.map(a => a.successor));

  getRelated(node, wpMap, childrenMap, successorMap, result);

  return result;
}

function getRelated(
  node: ProjectWorkPackageEntity,
  wpMap: Map<string | number, ProjectWorkPackageEntity>,
  childrenMap: Map<string | number, ProjectWorkPackageEntity[]>,
  successorMap: Map<string | number, (string | number)[]>,
  result: ProjectWorkPackageEntity[]) {

  if (result.contains(node))
    return;

  result.push(node);

  if (node.isNew || !node.startDate || !node.endDate)
    return;

  var successors = successorMap.get(node.id!)?.map(n => wpMap.get(n)).notNull();
  successors?.forEach(n => getRelated(n, wpMap, childrenMap, successorMap, result));

  var children = childrenMap.get(node.id!);
  children?.forEach(n => getRelated(n, wpMap, childrenMap, successorMap, result));

  if (node.parent)
    getRelated(wpMap.get(node.parent!.id!)!, wpMap, childrenMap, successorMap, result);
}
