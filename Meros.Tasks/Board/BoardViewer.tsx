import * as React from 'react'
import {
  TaskMessage, TaskEntity, CommentEntity, AttachmentEntity, ColumnEntity, TaskOperation, TaskMoveOptionsModel,
  BoardEntity, BoardFilterModel, BoardMessage, DueDateState, TaskPoolFilterModel
} from '../Meros.Tasks'
import { EntityLink } from '@framework/Search'
import { Finder } from '@framework/Finder'
import { TasksClient } from '../TasksClient'
import { Lite, is, newMListElement, toLite, getToString, SearchMessage } from '@framework/Signum.Entities'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { FileImage } from '@extensions/Signum.Files/Files'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import './board.css'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { classes, ifError } from '@framework/Globals'
import { EntityLine, TypeContext, EntityCombo, Binding, AutoLine } from '@framework/Lines'
import { Color } from '@framework/Basics/Color'
import {
  DragDropContext, Draggable, Droppable, DroppableProvided, DraggableLocation, DropResult, DroppableStateSnapshot,
  DraggableProvided, DraggableStateSnapshot, ResponderProvided
} from '@hello-pangea/dnd';
import { useAPI, useForceUpdate, useUpdatedRef } from '@framework/Hooks'
import { toNumberFormat } from '@framework/Reflection'
import { UserSelector } from './UserSelector'
import { PrioritySelector } from './PrioritySelector'
import { WorkingNotificationConfigIcon } from '../Templates/WorkingNotificationConfigWidget'
import { ValidationError } from '@framework/Services'
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project'
import { KeyNames } from '@framework/Components'
import { LinkButton } from '@framework/Basics/LinkButton'
import { getContrastingTextColor } from '../Templates/TaskLabel'
import { CreatedFromSelector } from './CreatedFromSelector'
import { Constructor } from '@framework/Constructor'

const TASK_POOL = "TaskPool";

export function BoardViewer(p: {
  boardInfo: TasksClient.BoardInfo,
  filter: BoardFilterModel,
  boardNotification: TasksClient.BoardNotificationResult | undefined;
  reloadBoardInfo: () => void,
  reloadNotificationConfig: () => void
}): React.JSX.Element {
  const [createOpen, setCreateOpen] = React.useState<Lite<ColumnEntity> | null>(null);
  const [showPool, setShowPool] = React.useState(false);
  const [poolHeight, setPoolHeight] = React.useState(200);
  const [isResizing, setIsResizing] = React.useState(false);
  const forceUpdate = useForceUpdate();
  const tpFilter = React.useMemo(() => TaskPoolFilterModel.New({}), []);
  var ctx = TypeContext.root(tpFilter, { labelColumns: 3, formSize: 'xs' });

  const users = Finder.useFetchLites({
    queryName: UserEntity,
    filterOptions: [{
      token: UserEntity.token(a => a.entity).expression<IDomainEntity[]>("Domains").any(),
      value: p.boardInfo.domain
    }],
    orderOptions: [{ token: UserEntity.token(a => a.entity).getToString(), orderType: "Ascending" }],
  });

  const forMe = React.useRef<boolean>(false);

  // Handle resize dragging
  const startResizeRef = React.useRef<number>(0);
  const startHeightRef = React.useRef<number>(0);

  const handleMouseDown = React.useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    startResizeRef.current = e.clientY;
    startHeightRef.current = poolHeight;
  }, [poolHeight]);

  React.useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const delta = startResizeRef.current - e.clientY;
      const maxHeight = window.innerHeight - 340; // Leave space for header and controls to prevent scrollbar
      const newHeight = Math.max(100, Math.min(maxHeight, startHeightRef.current + delta));
      setPoolHeight(newHeight);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  function handleDragEnd(result: DropResult, provided: ResponderProvided) {

    const { source, destination } = result;
    if (!destination)
      return;

    if (source.droppableId == destination.droppableId) {
      if (source.index == destination.index || source.droppableId == TASK_POOL)
        return;

      var col = p.boardInfo.columns.single(a => a.lite.id == source.droppableId);

      var index = destination.index;
      if (source.index < index)
        index++;

      var model = TaskMoveOptionsModel.New({
        column: col.lite,
        previous: col.tasks[index - 1]?.lite,
        next: col.tasks[index]?.lite,
      });

      var newTasks = [...col.tasks];

      const [removed] = newTasks.splice(source.index, 1);
      newTasks.splice(destination.index, 0, removed);

      col.tasks = newTasks;
      forceUpdate();

      Operations.API.executeLite(removed.lite, TaskOperation.Move, model)
        .then(() => p.reloadBoardInfo(), error => { p.reloadBoardInfo(); throw error; });
    } else {

      const sourceCol = source.droppableId == TASK_POOL ? TASK_POOL : p.boardInfo.columns.single(a => a.lite.id == source.droppableId);
      const destinationCol = destination.droppableId == TASK_POOL ? TASK_POOL : p.boardInfo.columns.single(a => a.lite.id == destination.droppableId);

      var model = TaskMoveOptionsModel.New({
        column: destinationCol == TASK_POOL ? undefined : destinationCol.lite,
        previous: destinationCol == TASK_POOL ? undefined : destinationCol.tasks[destination.index - 1]?.lite,
        next: destinationCol == TASK_POOL ? undefined : destinationCol.tasks[destination.index]?.lite,
      });

      const sourceTasks = sourceCol == TASK_POOL ? [...p.boardInfo.taskPool] : [...sourceCol.tasks];
      const destTasks = destinationCol == TASK_POOL ? [...p.boardInfo.taskPool] : [...destinationCol.tasks];

      const [removed] = sourceTasks.splice(source.index, 1);
      destTasks.splice(destination.index, 0, removed);

      if (sourceCol != TASK_POOL)
        sourceCol.tasks = sourceTasks;
      else
        p.boardInfo.taskPool = sourceTasks;
      if (destinationCol != TASK_POOL)
        destinationCol.tasks = destTasks;
      else
        p.boardInfo.taskPool = destTasks;

      forceUpdate();

      Operations.API.executeLite(removed.lite, TaskOperation.Move, model)
        .then(() => p.reloadBoardInfo(), error => { p.reloadBoardInfo(); throw error; });
    }
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 280px)' }}>
        <div className={classes("board-columns")} style={{ flex: showPool ? '1 1 auto' : '1 1 auto', minHeight: 0, overflow: 'auto' }}>
          {p.boardInfo.columns.map(c =>
            <div className="board-column-container" key={c.lite.id}>
              <Column columnInfo={c} reloadBoardInfo={p.reloadBoardInfo} reloadNotificationConfig={p.reloadNotificationConfig} notificationConfig={p.boardNotification?.columns[c.lite.id as number]}
                domain={p.boardInfo.domain} createOpen={createOpen} setCreateOpen={setCreateOpen} filter={p.filter} users={users ?? undefined} forMe={forMe}
                hidePriority={p.boardInfo.hidePriority} complexTaskCreate={p.boardInfo.complexTaskCreate} />
            </div>
          )}
        </div>
        <div style={{ flex: showPool ? `0 0 ${poolHeight + 40}px` : '0 0 40px', marginLeft: 5, marginRight: 5, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
          {showPool && (
            <div
              onMouseDown={handleMouseDown}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '8px',
                cursor: 'ns-resize',
                backgroundColor: isResizing ? '#0d6efd' : 'transparent',
                transition: isResizing ? 'none' : 'background-color 0.2s',
                zIndex: 10,
                borderTop: '1px solid #dee2e6'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0d6efd33'}
              onMouseLeave={(e) => { if (!isResizing) e.currentTarget.style.backgroundColor = 'transparent'; }}
            />
          )}
          <div className='mb-2 row' style={{ flex: '0 0 40px', alignItems: 'center', marginLeft: 0, marginRight: 0 }}>
            <div className="col-sm-4">
              <LinkButton href='#' title={showPool ? BoardMessage.Hide.niceToString() : BoardMessage.Show.niceToString()} className="text-decoration-none"
                onClick={e => {
                  e.preventDefault();
                  setShowPool(a => !a);
                }}
              ><FontAwesomeIcon className='' icon={showPool ? 'chevron-down' : 'chevron-right'} />
               <strong className='ms-2 text-body'>{BoardMessage._0TasksInPool.niceToString(p.boardInfo.taskPool?.length)}</strong>
              </LinkButton>
             
            </div>
            <div className="col-sm-2">
              {showPool && <div className='mt-2'><AutoLine ctx={ctx.subCtx(f => f.search)} onChange={forceUpdate} /></div>}
            </div>
            <div className="col-sm-4">
              {showPool && <div className='d-flex align-items-center'><small>{TaskEntity.nicePropertyName(t => t.createdFrom)}</small><CreatedFromSelector model={tpFilter} onChange={forceUpdate} /></div>}
            </div>
            <div className="col-sm-2">
              {showPool && (
                <LinkButton title={undefined} className="btn btn-sm btn-success float-end" onClick={() => handleCreateTaskInPool()}>
                  <FontAwesomeIcon icon="plus" /> {TaskMessage.CreateTask.niceToString()}
                </LinkButton>
              )}
            </div>
          </div>
          {showPool && <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}><Droppable droppableId={TASK_POOL}>
            {(provided: DroppableProvided, snapshot: DroppableStateSnapshot) => (
              <div className={classes("task-pool", snapshot.isDraggingOver && "")} ref={provided.innerRef} {...provided.droppableProps} >
                {p.boardInfo.taskPool?.map((t, i) => !matchesInPool(t, tpFilter) ? null : <TaskInPool key={t.lite.id} task={t} index={i} />)}
              </div>
            )}
          </Droppable></div>}
        </div>
      </div>
    </DragDropContext>
  );

  function handleCreateTaskInPool() {
    Constructor.construct(TaskEntity, { domain: p.boardInfo.domain, state: 'Open', assignedTo: p.filter.assignedTo })
      .then(pack => {
        const newTask = pack!;

        if (p.filter.parentTask) {
          newTask.fromTask = p.filter.parentTask;
          newTask.fromTaskRelationship = "Child";
        }

        newTask.labels = p.filter.labels.map(a => newMListElement(a.element));
        
        return Navigator.view(newTask).then(viewedTask => {
          if (viewedTask) {
            p.reloadBoardInfo();
          }
        });
      });
  }
}

function matchesInPool(task: TasksClient.TaskInfo, filter: TaskPoolFilterModel) {

  if (filter.type) {
    return task.createdFrom?.EntityType == filter.type;
  }

  var parts = (filter.search ?? "").toLowerCase().split(" ").filter(s => s.length > 0);

  var lowerTitle = task.title.toLowerCase();
  var taskCode = task.taskCode.toLowerCase();

  if (!parts.every(p => lowerTitle.contains(p) || taskCode.contains(p)))
    return false;


  return true;
}

function matches(task: TasksClient.TaskInfo, filter: BoardFilterModel) {
  if (filter.assignedTo != null && !is(task.assignedTo, filter.assignedTo))
    return false;

  if (filter.parentTaskRoute != null && !task.route.startsWith(filter.parentTaskRoute))
    return false;

  if (!filter.labels.every(l => task.labels.some(l2 => is(l2.lite, l.element))))
    return false;

  var parts = (filter.search ?? "").toLowerCase().split(" ").filter(s => s.length > 0);

  var lowerTitle = task.title.toLowerCase();
  var taskCode = task.taskCode.toLowerCase();

  if (!parts.every(p => lowerTitle.contains(p) || taskCode.contains(p)))
    return false;

  return true;
}

export function Column(p: {
  columnInfo: TasksClient.ColumnInfo,
  domain: Lite<IDomainEntity>,
  createOpen: Lite<ColumnEntity> | null,
  reloadBoardInfo: () => void,
  reloadNotificationConfig: () => void,
  notificationConfig: TasksClient.WorkingNotificationResult | undefined
  setCreateOpen: (c: Lite<ColumnEntity> | null) => void,
  filter: BoardFilterModel,
  hidePriority: boolean;
  complexTaskCreate: boolean;
  users: Lite<UserEntity>[] | undefined;
  forMe: React.MutableRefObject<boolean>;
}): React.JSX.Element {

  const isTextAreaOpen = is(p.columnInfo.lite, p.createOpen);

  const [foreTask, setForeTask] = React.useState<Lite<TaskEntity> | undefined>();


  function handleOnCreateClick() {
    if (!p.complexTaskCreate) {
      p.setCreateOpen(p.columnInfo.lite);
    } else {
      createNewTask(p.columnInfo, p.filter)
        .then(newTask => Navigator.view(newTask))
        .then(() => p.reloadBoardInfo());
    }
  }

  return (

    <div className={classes("column")}>
      <div className="d-flex">
        <h4>
          <WorkingNotificationConfigIcon lite={p.columnInfo.lite} onClick={() => TasksClient.API.changeWorkingNotificationConfig(p.columnInfo.lite).then(() => p.reloadNotificationConfig())} result={p.notificationConfig}
            style={{ display: "inline-block", marginRight: "10px", width: "19px", textAlign: "center" }} />
          <EntityLink lite={p.columnInfo.lite} className="board-name" onNavigated={() => { p.reloadBoardInfo(); p.reloadNotificationConfig(); }} />
        </h4>
        {p.columnInfo.archiveTasksOlderThan != null &&
          <small style={{ marginLeft: "auto", marginTop: "-2px" }} className="text-muted">
            {BoardMessage.ArchivedAfter0Days.niceToString().formatHtml(<strong>{p.columnInfo.archiveTasksOlderThan}</strong>)}
          </small>
        }
      </div>
      <Droppable droppableId={p.columnInfo.lite.id!.toString()}>
        {(provided: DroppableProvided, snapshot: DroppableStateSnapshot) => (
          <>
            <div className={classes("column-tasks", snapshot.isDraggingOver && "column-over")} /*ref={divRef}*/ ref={provided.innerRef} {...provided.droppableProps} /*onScroll={(e) => isBottomRef.current = (e.currentTarget.clientHeight + e.currentTarget.scrollTop == e.currentTarget.scrollHeight)}*/>
              {p.columnInfo.tasks.map((t, i) => !matches(t, p.filter) ? null :
                <Task key={t.lite.id} taskInfo={t} reload={p.reloadBoardInfo} columnInfo={p.columnInfo} index={i} domain={p.domain} users={p.users} isForeground={is(t.lite, foreTask)} setForeground={() => setForeTask(t.lite)} hidePriority={p.hidePriority} />
              )}
              {provided.placeholder}
              {isTextAreaOpen && !snapshot.isDraggingOver &&
                <CreateNewTextArea columnInfo={p.columnInfo} filter={p.filter} forMe={p.forMe} reload={p.reloadBoardInfo} onClose={() => p.setCreateOpen(null)} />
              }
              {!isTextAreaOpen && !snapshot.isDraggingOver &&
                <LinkButton title={undefined} className="column-add-task sf-pointer" onClick={handleOnCreateClick}>
                  {TaskMessage.CreateTask.niceToString()}
                </LinkButton>
              }
            </div>

          </>
        )}
      </Droppable>
    </div>
  );
}

function createNewTask(columnInfo: TasksClient.ColumnInfo, filter: BoardFilterModel, title?: string): Promise<TaskEntity> {
  return Operations.API.constructFromLite(columnInfo.lite, TaskOperation.CreateTaskFromColumn, title)
    .then(pack => {
      var newTask = pack!.entity;
      newTask.assignedTo = filter.assignedTo;

      if (filter.parentTask) {
        newTask.fromTask = filter.parentTask;
        newTask.fromTaskRelationship = "Child";
      }

      newTask.labels = filter.labels.map(a => newMListElement(a.element));
      newTask.modified = true;
      return newTask;
    });

}

export function CreateNewTextArea(p: {
  columnInfo: TasksClient.ColumnInfo,
  filter: BoardFilterModel,
  forMe: React.MutableRefObject<boolean>;
  reload: () => void;
  onClose: () => void,
}): React.JSX.Element {

  const textArea = React.useRef<HTMLTextAreaElement | null>(null);
  const forceUpdate = useForceUpdate();
  var setTextArea = React.useCallback((ta: HTMLTextAreaElement | null) => { textArea.current = ta; ta && ta.focus(); }, []);


  function createTask() {
    const ta = textArea.current!;
    if (ta.value.trim().length < 3) {
      ta.focus();
      return;
    }

    createNewTask(p.columnInfo, p.filter, ta.value.trim())
      .then(newTask => {
        if (p.forMe.current)
          newTask.assignedTo = toLite(AuthClient.currentUser());

        return Operations.API.executeEntity(newTask, TaskOperation.Save)
          .then(pack => {
            return Navigator.view(pack.entity).then(() => p.reload());
          })
          .catch(ifError(ValidationError, ve => {
            return Navigator.view(newTask).then(() => p.reload());
          }));
      })
      .then(() => {
        p.onClose();
      });
  }


  return (
    <div className="column-create-task-block">
      <textarea id="create-task-title" aria-label={TaskEntity.nicePropertyName(t => t.title)} placeholder={TaskEntity.nicePropertyName(t => t.title)} ref={setTextArea} onKeyDown={e => { if (e.key == KeyNames.enter) { e.preventDefault(); createTask(); } }}></textarea>
      <br />
      {!p.columnInfo.assignedToMandatory &&
        <>
          <label>
            <input type="checkbox" checked={p.forMe.current} onChange={e => { p.forMe.current = e.currentTarget.checked; forceUpdate(); }} /> <small className="text-muted">{BoardMessage.CreateTaskWithMeAsOwner.niceToString()}</small>
          </label>
          <br />
        </>
      }
      <LinkButton title={undefined} className="btn btn-success btn-sm column-create-task-button" onClick={e => { createTask(); }}>{TaskMessage.Create.niceToString()}</LinkButton>
      <LinkButton className="btn btn-sm column-create-task-cancel sf-pointer" title={BoardMessage.Close.niceToString()} onClick={e => p.onClose()}>
        <FontAwesomeIcon aria-hidden={true} icon="xmark" />
      </LinkButton>
    </div>
  );
}

export interface TaskProps {

  taskInfo: TasksClient.TaskInfo,
  index: number;
  columnInfo: TasksClient.ColumnInfo;
  domain: Lite<IDomainEntity>,
  reload: () => void,
  setForeground: () => void,
  isForeground: boolean;
  hidePriority: boolean;
  users: Lite<UserEntity>[] | undefined
}

export const Task: React.NamedExoticComponent<TaskProps> =
  React.memo(function Task(p: TaskProps): React.ReactElement {

    const forceUpdate = useForceUpdate();
    const ti = p.taskInfo;

    return (
      <Draggable draggableId={p.taskInfo.lite.id!.toString()} index={p.index}>
        {(providedDraggable: DraggableProvided, snapshotDraggable: DraggableStateSnapshot) => (
          <div className={classes("task", p.isForeground && "task-foreground")} draggable={true}
            onClick={e => Navigator.view(p.taskInfo.lite).then(() => p.reload())}
            ref={providedDraggable.innerRef}
            {...providedDraggable.draggableProps}
            {...providedDraggable.dragHandleProps}
          >
            {!p.hidePriority && <PrioritySelector priority={ti.priority} onOpen={p.setForeground} onChange={prio => {
              ti.priority = prio ?? undefined;
              forceUpdate();
              Operations.API.executeLite(ti.lite, TaskOperation.ChangePriority, prio)
                .then(() => Operations.notifySuccess());
            }} />
            }
            <span style={{ overflow: 'hidden' }}>{ti.title}</span>

            {ti.firstImage != null &&
              <div className="task-image">
                <FileImage file={ti.firstImage} style={{ maxWidth: "150px", maxHeight: "150px" }} draggable={false} />
              </div>
            }

            {(ti.labels.length > 0) &&
              <ul className="task-tags">
                {ti.labels.map((t) =>
                  <li className="task-tag" style={{ backgroundColor: t.color || TasksClient.defaultGray, color: getContrastingTextColor(t.color ?? "#f8f9fa") }} key={t.lite.id} title={getToString(t.lite)! + (t.labelType == null ? "" : " (" + getToString(t.labelType) + ")")}>{getToString(t.lite)!.etc(20)}</li>
                )}
              </ul>
            }


            <div style={{ display: "flex", alignItems: "center", marginTop: "6px" }}>
              <UserSelector users={p.users} user={ti.assignedTo} onOpen={p.setForeground} onChange={user => {
                ti.assignedTo = user;
                forceUpdate();
                Operations.API.executeLite(ti.lite, TaskOperation.ChangeAssignedTo, ti.assignedTo)
                  .then(() => Operations.notifySuccess());
              }} />
              {React.cloneElement(< ul className="task-icons me-auto" />, undefined,
                ...TasksClient.taskCardElements.map((f) => f(ti))
              )}
              <small className="task-id ms-2 mt-1">{ti.taskCode.after("-")}</small>
            </div>
          </div >
        )}
      </Draggable>
    );
  }, (prev, next) =>
    is(prev.taskInfo.lite, next.taskInfo.lite) &&
    prev.taskInfo.hashCode == next.taskInfo.hashCode &&
    prev.index == next.index &&
    prev.users == next.users &&
    prev.isForeground == next.isForeground
    //is(prev.taskInfo.lite, prev.drag.draggingTask) == is(next.taskInfo.lite, next.drag.draggingTask)
  );

function TaskInPool(p: { task: TasksClient.TaskInfo, index: number }) {
  const forceUpdate = useForceUpdate();
  const ti = p.task;

  return (
    <Draggable draggableId={p.task.lite.id!.toString()} index={p.index}>
      {(providedDraggable: DraggableProvided, snapshotDraggable: DraggableStateSnapshot) => (
        <div className={classes("task-in-pool")} draggable={true}
          onClick={e => Navigator.view(p.task.lite)}
          ref={providedDraggable.innerRef}
          {...providedDraggable.draggableProps}
          {...providedDraggable.dragHandleProps}
        >
          <span style={{ overflow: 'hidden' }}>{ti.title}</span>
          {p.task.createdFrom && (
            <div className="task-type-icon">
              {TasksClient.TaskTypeIcon[p.task.createdFrom.EntityType]}
            </div>
          )}
        </div >
      )}
    </Draggable>
  );

}
