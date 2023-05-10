import { DateTime } from 'luxon'
import * as React from 'react'
import { TaskMessage, TaskEntity, CommentEntity, AttachmentEntity, ColumnEntity, ProjectEntity, TaskOperation, TaskMoveOptionsModel, BoardEntity, BoardFilterModel, WorkLogEntity, BoardMessage, DueDateState } from '../Agile360.Working'
import { EntityLink } from '@framework/Search'
import * as Finder from '@framework/Finder'
import { BoardInfo, ColumnInfo, TaskInfo, defaultGray, NotificationResult, BoardNotificationResult, API, dueDateStateClass } from '../WorkingClient'
import { Lite, is, newMListElement, toLite, getToString } from '@framework/Signum.Entities'
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient'
import { FileImage } from '@extensions/Signum.Files/Files'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import './board.css'
import * as Operations from '@framework/Operations'
import * as Navigator from '@framework/Navigator'
import { KeyCodes } from '@framework/Components'
import { classes, ifError } from '@framework/Globals'
import { EntityLine, TypeContext, EntityCombo, Binding } from '@framework/Lines'
import { Color } from '@framework/Basics/Color'
import { DragDropContext, Draggable, Droppable, DroppableProvided, DraggableLocation, DropResult, DroppableStateSnapshot, DraggableProvided, DraggableStateSnapshot, ResponderProvided } from 'react-beautiful-dnd';
import { useAPI, useForceUpdate, useUpdatedRef } from '@framework/Hooks'
import { toNumberFormat } from '@framework/Reflection'
import { UserSelector } from './UserSelector'
import { PrioritySelector } from './PrioritySelector'
import { NotificationConfigIcon } from '../Templates/NotificationConfigWidget'
import { ValidationError } from '@framework/Services'

export function Board(p: {
  boardInfo: BoardInfo,
  filter: BoardFilterModel,
  boardNotification: BoardNotificationResult | undefined;
  reloadBoardInfo: () => void,
  reloadNotificationConfig: () => void,
}) {
  const [createOpen, setCreateOpen] = React.useState<Lite<ColumnEntity> | null>(null);
  const forceUpdate = useForceUpdate();

  const users = Finder.useFetchLites({
    queryName: UserEntity,
    filterOptions: [{
      token: UserEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(),
      value: p.boardInfo.project
    }],
    orderOptions: [{ token: UserEntity.token(a => a.entity).getToString(), orderType: "Ascending" }],
  });


  const forMe = React.useRef<boolean>(false);


  function handleDragEnd(result: DropResult, provided: ResponderProvided) {

    const { source, destination } = result;
    if (!destination)
      return;

    if (source.droppableId == destination.droppableId) {
      if (source.index == destination.index)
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

      const sourceCol = p.boardInfo.columns.single(a => a.lite.id == source.droppableId);
      const destinationCol = p.boardInfo.columns.single(a => a.lite.id == destination.droppableId);

      var model = TaskMoveOptionsModel.New({
        column: destinationCol.lite,
        previous: destinationCol.tasks[destination.index - 1]?.lite,
        next: destinationCol.tasks[destination.index]?.lite,
      });

      const sourceTasks = [...sourceCol.tasks];
      const destTasks = [...destinationCol.tasks];

      const [removed] = sourceTasks.splice(source.index, 1);
      destTasks.splice(destination.index, 0, removed);

      sourceCol.tasks = sourceTasks;
      destinationCol.tasks = destTasks;

      forceUpdate();

      Operations.API.executeLite(removed.lite, TaskOperation.Move, model)
        .then(() => p.reloadBoardInfo(), error => { p.reloadBoardInfo(); throw error; });
    }
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className={classes("board-columns")}>
        {p.boardInfo.columns.map(c =>
          <div className="board-column-container" key={c.lite.id}>
            <Column columnInfo={c} reloadBoardInfo={p.reloadBoardInfo} reloadNotificationConfig={p.reloadNotificationConfig} notificationConfig={p.boardNotification?.columns[c.lite.id as number]}
              project={p.boardInfo.project} createOpen={createOpen} setCreateOpen={setCreateOpen} filter={p.filter} users={users ?? undefined} forMe={forMe}
              hidePriority={p.boardInfo.hidePriority} complexTaskCreate={p.boardInfo.complexTaskCreate} />
          </div>
        )}
      </div>
    </DragDropContext>
  );
}

function matches(task: TaskInfo, filter: BoardFilterModel) {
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
  columnInfo: ColumnInfo,
  project: Lite<ProjectEntity>,
  createOpen: Lite<ColumnEntity> | null,
  reloadBoardInfo: () => void,
  reloadNotificationConfig: () => void,
  notificationConfig: NotificationResult | undefined
  setCreateOpen: (c: Lite<ColumnEntity> | null) => void,
  filter: BoardFilterModel,
  hidePriority: boolean;
  complexTaskCreate: boolean;
  users: Lite<UserEntity>[] | undefined;
  forMe: React.MutableRefObject<boolean>;
}) {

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
          <NotificationConfigIcon lite={p.columnInfo.lite} onClick={() => API.changeNotificatioConfig(p.columnInfo.lite).then(() => p.reloadNotificationConfig())} result={p.notificationConfig}
            style={{ display: "inline-block", marginRight: "10px", width: "19px", textAlign: "center" }} />
          <EntityLink lite={p.columnInfo.lite} onNavigated={() => { p.reloadBoardInfo(); p.reloadNotificationConfig(); }} />
        </h4>
        {p.columnInfo.archiveTasksOlderThan != null &&
          <small style={{ marginLeft: "auto" }} className="text-muted">
            {BoardMessage.ArchivedAfter0Days.niceToString().formatHtml(<strong>{p.columnInfo.archiveTasksOlderThan}</strong>)}
          </small>
        }
      </div>
      <Droppable droppableId={p.columnInfo.lite.id!.toString()}>
        {(provided: DroppableProvided, snapshot: DroppableStateSnapshot) => (
          <>
            <div className={classes("column-tasks", snapshot.isDraggingOver && "column-over")} /*ref={divRef}*/ ref={provided.innerRef} {...provided.droppableProps} /*onScroll={(e) => isBottomRef.current = (e.currentTarget.clientHeight + e.currentTarget.scrollTop == e.currentTarget.scrollHeight)}*/>
              {p.columnInfo.tasks.map((t, i) => !matches(t, p.filter) ? null :
                <Task key={t.lite.id} taskInfo={t} reload={p.reloadBoardInfo} columnInfo={p.columnInfo} index={i} project={p.project} users={p.users} isForeground={is(t.lite, foreTask)} setForeground={() => setForeTask(t.lite)} hidePriority={p.hidePriority} />
              )}
              {provided.placeholder}
              {isTextAreaOpen && !snapshot.isDraggingOver &&
                <CreateNewTextArea columnInfo={p.columnInfo} filter={p.filter} forMe={p.forMe} reload={p.reloadBoardInfo} onClose={() => p.setCreateOpen(null)} />
              }
              {!isTextAreaOpen && !snapshot.isDraggingOver &&
                <a className="column-add-task sf-pointer" onClick={handleOnCreateClick}>
                  {TaskMessage.CreateTask.niceToString()}
                </a>
              }
            </div>

          </>
        )}
      </Droppable>
    </div>
  );
}

function createNewTask(columnInfo: ColumnInfo, filter: BoardFilterModel, title?: string): Promise<TaskEntity>  {
  return Operations.API.constructFromLite(columnInfo.lite, TaskOperation.CreateTaskFromColumn, title )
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
  columnInfo: ColumnInfo,
  filter: BoardFilterModel,
  forMe: React.MutableRefObject<boolean>;
  reload: () => void;
  onClose: () => void,
}) {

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
          .catch(ifError(ValidationError, ve => Navigator.view(newTask)));
      })
      .then(pack => {
        p.reload();
        ta.value = "";
        ta.focus();
      });
  }


  return (
    <div className="column-create-task-block">
      <textarea placeholder={TaskEntity.nicePropertyName(t => t.title)} ref={setTextArea} onKeyDown={e => { if (e.keyCode == KeyCodes.enter) { e.preventDefault(); createTask(); } }}></textarea>
      <br />
      {!p.columnInfo.assignedToMandatory &&
        <>
          <label>
            <input type="checkbox" checked={p.forMe.current} onChange={e => { p.forMe.current = e.currentTarget.checked; forceUpdate(); }} /> <small className="text-muted">{BoardMessage.CreateTaskWithMeAsOwner.niceToString()}</small>
          </label>
          <br />
        </>
      }
      <a className="btn btn-success btn-sm column-create-task-button" href="#" onClick={e => { e.preventDefault(); createTask(); }}>{TaskMessage.Create.niceToString()}</a>
      <a type="button" className="btn btn-sm column-create-task-cancel sf-pointer" onClick={e => p.onClose()}>
        <FontAwesomeIcon icon="xmark" />
      </a>
    </div>
  );
}

export const Task = React.memo(function Task(p: {
  taskInfo: TaskInfo,
  index: number;
  columnInfo: ColumnInfo;
  project: Lite<ProjectEntity>,
  reload: () => void,
  setForeground: () => void,
  isForeground: boolean;
  hidePriority: boolean;
  users: Lite<UserEntity>[] | undefined
}) {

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
                <li className="task-tag" style={{ backgroundColor: t.color || defaultGray, color: Color.parse(t.color || defaultGray).opositePole().toString() }} key={t.lite.id} title={getToString(t.lite)! + (t.labelType == null ? "" : " (" + getToString(t.labelType) + ")")}>{getToString(t.lite)!.etc(20)}</li>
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
            <ul className="task-icons me-auto">
              {ti.hasDescription &&
                <li title={TaskEntity.nicePropertyName(t => t.description)}>
                  <FontAwesomeIcon icon="align-left" />
                </li>
              }
              {ti.comments > 0 &&
                <li title={CommentEntity.nicePluralName()} >
                  <FontAwesomeIcon icon="comments" /> <span>&nbsp;{ti.comments}</span>
                </li >
              }
              {ti.attachments > 0 &&
                <li title={AttachmentEntity.nicePluralName()} >
                  <FontAwesomeIcon icon="paperclip" /> <span>&nbsp;{ti.attachments}</span>
                </li >
              }
              {ti.workHours > 0 &&
                <li title={WorkLogEntity.nicePluralName()} >
                  <FontAwesomeIcon icon="hourglass" /> <span>&nbsp;{toNumberFormat("0.##").format(ti.workHours)}</span>
                </li >
              }
              {ti.dueDate &&
                <li className={dueDateStateClass(ti.dueDateState)}
                  title={TaskEntity.nicePropertyName(t => t.dueDate) + " " + DateTime.fromISO(ti.dueDate).toFormat("DDD") + (ti.dueDateState ? (" (" + DueDateState.niceToString(ti.dueDateState) + ")") : "")} >
                <FontAwesomeIcon icon="clock" /> <span>&nbsp;{DateTime.fromISO(ti.dueDate).toRelativeCalendar()}</span>
                </li >
              }
              {ti.subTasks.length > 0 &&
                <li className={"text-warning"} title={TaskMessage.ChildTasks.niceToString()} >
                  <FontAwesomeIcon icon="clipboard-check" /> <span>
                    {ti.subTasks.filter(a => a.state == "ArchivedDone" || a.inDoneColumn).length} / {ti.subTasks.filter(a => a.state == "Active" || a.state == "ArchivedDone").length}
                  </span>
                </li >
              }
            </ul >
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
