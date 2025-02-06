import { Lite, is, toLite, EntityControlMessage, JavascriptMessage, OperationMessage, getToString } from '@framework/Signum.Entities';
import { TypeContext } from '@framework/TypeContext';
import * as React from 'react';
import { useEffect } from 'react';
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { KeyNames } from '../../../../Framework/Signum/React/Components';
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus';
import { classes, DomUtils } from '../../../../Framework/Signum/React/Globals';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { FontAwesomeIcon, AutoLine, EntityCombo } from '../../../../Framework/Signum/React/Lines';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';
import { Operations } from '../../../../Framework/Signum/React/Operations';
import { PSCMoveTo, PSCMessage } from '../../PSC/Meros.Planning.PSC';
import { PSCClient, isLockedByUser, isReadOnly, errorMsg } from '../../PSC/PSCClient';
import { ProjectWorkPackageEntity, PlannerView, WPMoveModel, ProjectWorkPackageOperation, WorkPackageMessage } from '../Meros.Planning.WorkPackage';
import { NodeInfo, WPInfo, ManualDateError } from './ProjectPlannerPage';
import { DateTime } from 'luxon'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal';
import { CollectionMessage } from '../../../../Framework/Signum/React/Signum.External';
import { PLAN_LINE_COLOR } from './ProjectWorkPackagesChart';

type DraggedPosition = "Top" | "Bottom";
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


export function WorkPackageRow(p: {
    wpTreeHandle: WPTreeHandle;
    hasWriteAccess: boolean;
    node: ProjectWorkPackageEntity;
    nodes: NodeInfo[];
    focusedNode?: Lite<ProjectWorkPackageEntity>;
    onFocus: (n: ProjectWorkPackageEntity) => void;
    onSaveAndRemoveLock: (n: NodeInfo) => void;
    onReload: () => void;
    connections: PSCClient.PSCConnection[];
    isInfoExpanded: boolean;
    expandedNodes: number[];
    setExpanded: (node: ProjectWorkPackageEntity) => void;
    wpInfoMap: Map<string | number, WPInfo> | null;
    viewMode: PlannerView;
}): React.JSX.Element {
    var node = p.node;
    const forceUpdate = useForceUpdate();
    const children = p.nodes.filter(n => is(n.node.parent, node));
    const hasChild = children.length > 0;
    var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || node.isNew);

    const [isClickInside, setIsClickInside] = React.useState(false);
    const rowDiv = React.useRef<HTMLDivElement>(null);
    const [disableAutoFocus, setDisableAutoFocus] = React.useState(false);
    const [duration, setDuration] = React.useState<number | string>(workingDaysBetween(node.startDate, node.endDate) ?? '');
    useEffect(() => {
        var nd = workingDaysBetween(node.startDate, node.endDate) ?? '';
        setDuration(nd);
    }, [node.startDate, node.endDate]);

    var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
    var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
    var isExpanded = node.id && p.expandedNodes.contains(Number(node.id));
    var nodeInfo = p.nodes.single(n => is(n.node, node));
    const level = nodeInfo.newMode != null ? (nodeInfo.source!.node.routeId?.match(/\./g)!.length ?? 1) : node.isNew ? 1 : node.routeId!.match(/\./g)!.length;
    var index = p.nodes.indexOf(nodeInfo);
    var infoIsReadOnly = ctx.readOnly || children.length > 0 ? true : undefined;
    const wpInfo = node.isNew ? undefined : p.wpInfoMap?.get(node.id!);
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
    console.log(disableAutoFocus);
    return (
        <div style={{ position: 'relative' }}>
            {focusedUsers.length > 0 && <div style={{ position: 'absolute', top: -14, right: 0 }}>
                <div className='d-flex align-items-center'>
                    {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)}
                </div>
            </div>}
            <div ref={rowDiv} className={classes('row pscrow m-0', editMode ? 'editing' : undefined)}
                style={{
                  minHeight: 50, borderBottom: `1px solid ${PLAN_LINE_COLOR}`, backgroundColor: !node.isNew && editMode ? '#add8e666' : ctx.readOnly ? '#bfbfbf66' : undefined,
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
                    var targetRow = DomUtils.closest(e.relatedTarget as HTMLElement, "div.pscrow");
                    var isModal = DomUtils.closest(e.relatedTarget as HTMLElement, ".modal");

                    if (!isClickInside && (targetRow == null || targetRow.dataset.pscId != node.id)) {
                        p.onSaveAndRemoveLock(nodeInfo);
                    }

                    if (!isModal && targetRow) {
                        setDisableAutoFocus(false);
                    }
                    console.log(disableAutoFocus, e);
                }}

                onClick={e => {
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
                    }}>
                        <div className='mx-1' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined }}>
                            <small>{node.routeId!}</small>
                        </div>
                        <div style={{ flexGrow: 1, marginRight: 5 }}>
                            <AutoFocus disabled={disableAutoFocus || !is(node, p.focusedNode)}>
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
                                                    p.nodes.insertAt(index + 1, { node: newSibling, source: nodeInfo, newMode: 'sibling' });
                                                    p.onFocus(newSibling);
                                                }
                                            }
                                        }
                                    }} />
                            </AutoFocus>
                            <span style={{ position: 'absolute', marginTop: -15 }}>{errorMsg(node, ctx.memberInfo(n => n.title))}</span>
                        </div>
                    </div>
                </div>

                <div className={classes('d-flex align-items-center p-0', p.isInfoExpanded ? 'col-sm-6' : 'col-sm-3')}>
                    <div className="d-flex p-0">
                        {p.isInfoExpanded && p.viewMode == 'Manual' && <div className="d-flex p-0">
                            <DateInput ctx={ctx.subCtx(wp => wp.startDate)} onChange={forceUpdate} readOnly={infoIsReadOnly} errors={wpInfo ? wpInfo.errors.filter(e => e.source == 'Start') : []} />
                            <DateInput ctx={ctx.subCtx(wp => wp.endDate)} onChange={forceUpdate} readOnly={infoIsReadOnly} errors={wpInfo ? wpInfo.errors.filter(e => e.source == 'End') : []} />
                            <Duration readOnly={infoIsReadOnly} ctx={ctx} setDuration={setDuration} refresh={forceUpdate} duration={duration} />
                        </div>}
                        {p.isInfoExpanded && p.viewMode == 'Effort' && <div className="d-flex p-0">
                            <EntityCombo ctx={ctx.subCtx(wp => wp.assignedTo)}
                                selectHtmlAttributes={{ style: { minWidth: 150, border: 0, backgroundColor: infoIsReadOnly ? '#e9ecef' : undefined } }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly} />
                            <AutoLine ctx={ctx.subCtx(wp => wp.minimumEffort)} unit={''}
                                valueHtmlAttributes={{ style: { marginLeft: 5, width: 50, border: 0, backgroundColor: infoIsReadOnly ? '#e9ecef' : undefined } }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly} />
                            <AutoLine ctx={ctx.subCtx(wp => wp.riskDrivenEffort)} unit={''}
                                valueHtmlAttributes={{ style: { marginLeft: 5, marginRight: 5, width: 50, border: 0, backgroundColor: infoIsReadOnly ? '#e9ecef' : undefined } }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly} />
                        </div>}
                        <div className={classes("d-flex p-0 align-items-center")}>
                            {p.viewMode == PlannerView.value('Manual') && <AutoLine ctx={ctx.subCtx(wp => wp.progress)}
                                valueHtmlAttributes={{ className: 'px-0', style: { border: 0, backgroundColor: infoIsReadOnly ? '#e9ecef' : undefined } }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly} />}
                            {p.viewMode == PlannerView.value('Effort') && <AutoLine ctx={ctx.subCtx(wp => wp.plannedEffort)} unit={''}
                                valueHtmlAttributes={{ style: { width: 50, border: 0, backgroundColor: infoIsReadOnly ? '#e9ecef' : undefined } }} readOnly={infoIsReadOnly} readonlyAsPlainText={infoIsReadOnly} />}
                            {<div className='d-flex row-actions mx-1' style={{ visibility: ctx.readOnly || ctx.value.isNew ? 'hidden' : undefined }}>
                                <div style={{ opacity: ctx.value.modified ? 0.2 : 1 }}>
                                    <div
                                        draggable={!node.isNew}
                                        onDragStart={handleDragStart}
                                        onDragEnd={handleDragEnd}
                                        style={{ cursor: 'move' }}
                                    ><FontAwesomeIcon fontSize={'small'} icon="arrows-up-down-left-right" title={EntityControlMessage.Move.niceToString()} /></div>
                                </div>
                                <div className='ms-1 text-center'>
                                    <a href='#' className='' title={EntityControlMessage.Remove.niceToString()}
                                        onClick={e => {
                                            e.preventDefault();
                                            setDisableAutoFocus(true);
                                            Navigator.view(node).then(a => {
                                                setDisableAutoFocus(false);
                                                p.onReload();
                                            });
                                        }}>
                                        <FontAwesomeIcon fontSize={'small'} icon={"arrow-up-right-from-square"} />
                                    </a>
                                </div>
                                <div className='ms-1 text-center'>
                                    <a href='#' className='' title={PSCMessage.AddChild.niceToString()} onClick={e => {
                                        e.preventDefault();
                                        if (!isExpanded)
                                            p.setExpanded(node);
                                        var child = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: toLite(node) } as any);
                                        var lastChild = p.nodes.filter(n => is(n.node.parent, node)).orderBy(n => n.node.routeId).lastOrNull();
                                        var newChildIndex = (lastChild ? p.nodes.indexOf(lastChild) : index) + 1;
                                        p.nodes.insertAt(newChildIndex, { node: child, source: nodeInfo, newMode: 'child' });
                                        p.onFocus(child);
                                    }}><FontAwesomeIcon fontSize={'small'} icon={"diagram-subtask"} />
                                    </a>
                                </div>
                                <div className='ms-1 text-center'>
                                    <a href='#' className='' title={PSCMessage.InsertSibling.niceToString()} onClick={e => {
                                        e.preventDefault();
                                        var newSibling = ProjectWorkPackageEntity.New({ projectPlan: node.projectPlan, parent: node.parent });
                                        p.nodes.insertAt(index + 1, { node: newSibling, source: nodeInfo, newMode: 'sibling' });
                                        p.onFocus(newSibling);
                                    }}><FontAwesomeIcon fontSize={'small'} icon={"diagram-next"} />
                                    </a>
                                </div>
                                <div className='ms-1 text-center'>
                                    <a href='#' className='' title={EntityControlMessage.Remove.niceToString()}
                                        onClick={e => handleDelete(e, node, ProjectWorkPackageOperation.Delete.key, p.onReload, p.connections, p.nodes.map(n => n.node))}>
                                        <FontAwesomeIcon fontSize={'small'} icon={"trash-can"} />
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

interface DateInputProps {
  ctx: TypeContext<string | null>;
  onChange: () => void
  errors: ManualDateError[]
  readOnly?: boolean,
}

export function DateInput({ ctx, onChange, readOnly, errors }: DateInputProps): React.JSX.Element {
  var format = 'dd.MM.yyyy';
  const [date, setDate] = React.useState(ctx.value ? DateTime.fromISO(ctx.value).toFormat(format) : '');
  const [dateError, setDateError] = React.useState('');

  React.useEffect(() => {
    setDate(ctx.value ? DateTime.fromISO(ctx.value).toFormat(format) : '');
  }, [ctx.value]);

  React.useEffect(() => {
    if (date) {
      var d = DateTime.fromFormat(date, format);
      if (!d.isValid || d.weekday > 5)
        setDateError(`${WorkPackageMessage.DateIsInvalid.niceToString()} ${!d.isValid ? '' : ': ' + d.toFormat('DDDD')}`);
      else
        setDateError('');
    }
    else
      setDateError('');
  }, [date]);

  return (<input className='form-control form-control-sm px-1 me-1' type='text'
    readOnly={readOnly}
    disabled={readOnly}
    placeholder='dd.mm.yyyy'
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

      ctx.value = DateTime.fromFormat(date, format).toISODate();
      onChange();
    }}
    value={date}
    title={dateError + '\n' + errors.map(e => e.message).join('\n')}
    style={{ border: dateError || errors.some(e => e.type == 'Error') ? '1px solid red' : errors.some(e => e.type == 'Warning') ? '1px solid orange' : 0, height: 31, width: 103 }}
  />
  );
}

export function Duration({ readOnly, ctx, setDuration, refresh, duration }: { readOnly: boolean | undefined, ctx: TypeContext<ProjectWorkPackageEntity>, setDuration: React.Dispatch<React.SetStateAction<string | number>>, refresh: () => void, duration: string | number }): React.JSX.Element {
  return <div className="d-flex align-items-center me-1" style={{ minWidth: 50, backgroundColor: readOnly ? '#e9ecef' : undefined }}>
    <input className='form-control form-control-sm px-1 me-1' inputMode='numeric'
      readOnly={readOnly}
      disabled={readOnly}
      onChange={e => {
        const input = e.currentTarget
        var value = parseInt(input.value)
        if (isNaN(value) || !ctx.value.startDate) {
          setDuration('')
          input.value = ''
          ctx.value.endDate = ''
          ctx.value.effectiveDuration = 0
        }
        else {
          setDuration(value)
          ctx.value.endDate = addWorkingDays(ctx.value.startDate, value)
          ctx.value.effectiveDuration = value
        }
        ctx.value.modified = true
        refresh()
      }}
      value={duration}
      style={{ border: 0, height: 31 }} />

    <small className=''>{WorkPackageMessage.Days.niceToString()[0]}</small>
  </div>
}

export async function handleDelete(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>, node: ProjectWorkPackageEntity, operationKey: string, onRefresh: () => void, connections: PSCClient.PSCConnection[] | null, nodes: ProjectWorkPackageEntity[]): Promise<void> {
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
  var deleteing = nodes.filter(n => n.routeId?.startsWith(node.routeId!)).map(n => toLite(n));
  var isPrerequisite = nodes.flatMap(n => n.prerequisites).some(p => deleteing.some(d => is(p.element, d)));

  var result = await MessageModal.show({
    title: OperationMessage.Confirm.niceToString(),
    message: isPrerequisite ? WorkPackageMessage.TheWorkPackage0IsUsedAsPrerequisitePleaseConfirmYouWantToDeleteItWithAllItsChildrenAndRemoveFromPrerequisitesList.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(node)}</strong>) :
      WorkPackageMessage.PleaseConfirmYouWantToDeleteWorkPackage0WithAllChildren.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(node)}</strong>),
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

export function workingDaysBetween(start: string | null, end: string | null): number | undefined {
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
