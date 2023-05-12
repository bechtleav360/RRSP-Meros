import * as React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { ajaxPost, ajaxGet, ValidationError, ServiceError } from '@framework/Services';
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as Constructor from '@framework/Constructor'
import { AlternativeOperationSetting, ConstructorOperationSettings, EntityOperationContext, EntityOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import {
  BoardEntity, TaskEntity, ColumnEntity, LabelEntity, NotificationType, AttachmentType, TaskOperation, CalendarModelEntiy,
  TaskRelationshipType, LabelTypeEntity, TaskMessage, BoardOperation, ColumnOperation, SyncIntegrationEmbedded,
  LabelOperation, TaskState, CommentEntity, SynchronizationEntity, AttachmentEntity, TaskAlert, AttachmentAlert,
  CommentAlert, LabelState, BoardState, TaskPriority, DueDateState, DynamicTaskScriptEntity, DynamicTaskScriptEval,
  LabelKind, LabelLiteModel, AccessTokenEntity, ProjectWorkingMixin, AccessTokenType, SynchronizationOperation
} from './Meros.Working'
import { ImportComponent } from '@framework/ImportComponent'
import { Lite, Entity, toLite, getToString, SearchMessage, newMListElement, EntityPack, registerToString, is } from '@framework/Signum.Entities';
import { FilePathEmbedded } from '@extensions/Signum.Files/Signum.Files';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient';
import * as QuickLinks from '@framework/QuickLinks';
import SelectorModal from '@framework/SelectorModal';
import MessageModal from '@framework/Modals/MessageModal';
import { newLite, PropertyRoute, symbolNiceName, tryGetTypeInfo } from '@framework/Reflection';
import ErrorModal from '@framework/Modals/ErrorModal';
import { QueryString } from '@framework/QueryString';
import { classes, ifError } from '@framework/Globals';
import { ITaskEntity, ITaskOperation } from '@extensions/Signum.Scheduler/Signum.Scheduler';
import { andClose, andNew } from '@framework/Operations/EntityOperations';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FindOptionsAutocompleteConfig, ValueLine } from '@framework/Lines';
import { TypeaheadOptions } from '@framework/Components/Typeahead';
import { EntityLink, FilterOption, FindOptions, SearchControlLoaded } from '@framework/Search';
import { hoursToDuration } from './Templates/DurationLine';
import { Color } from '@framework/Basics/Color';
import { TaskHtmlViewer } from './Templates/TaskHtmlEditor';
import * as Widgets from '@framework/Frames/Widgets';
import WorkingNotificationConfigWidget from './Templates/WorkingNotificationConfigWidget';
import { findIconDefinition } from '@fortawesome/fontawesome-svg-core';
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries';
import ValueLineModal from '@framework/ValueLineModal';
import { green, red, violet, yellow } from '../Meros.Project/ProjectClient'
import { ProjectEntity } from '../Meros.Project/Meros.Project';
import { ProgressModal } from './Templates/ProgressModal';


export const defaultGray = "rgb(248, 249, 250)";

export function start(options: { routes: RouteObject[] }) {

  options.routes.push({ path: "/board/:boardId/:boardName?", element: <ImportComponent onImport={() => import("./Board/BoardPage")} /> });
  Navigator.addSettings(new EntitySettings(BoardEntity, b => import('./Templates/Board')));
  Navigator.addSettings(new EntitySettings(TaskEntity, t => import('./Templates/Task'), {
    modalSize: "xl",
    autocomplete: fo => getTaskAutocompleteConfig(fo, undefined)
  }));
  Navigator.addSettings(new EntitySettings(CommentEntity, t => import('./Templates/Comment')));

  Navigator.addSettings(new EntitySettings(AttachmentEntity, undefined, { isReadOnly: true }));
  Navigator.addSettings(new EntitySettings(ColumnEntity, t => import('./Templates/Column')));

  Navigator.addSettings(new EntitySettings(LabelEntity, t => import('./Templates/Label'), {
    renderLite: (lite, hl) => {
      if (LabelLiteModel.isInstance(lite.model)) {
        var color = lite.model.color ?? defaultGray;

        return (
          <small style={{
            whiteSpace: "nowrap",
            color: Color.parse(color).opositePole().toString(),
            borderColor: color,
            backgroundColor: color,
            padding: "1px 4px",
          }} title={getToString(lite.model)}>
            {hl.highlight(getToString(lite.model))}
          </small>
        );
      }

      if (typeof lite.model == "string")
        return hl.highlight(lite.model);

      return lite.EntityType;
    }
  }));
  Navigator.addSettings(new EntitySettings(AccessTokenEntity, t => import('./Templates/AccessToken')));
  Navigator.addSettings(new EntitySettings(SyncIntegrationEmbedded, t => import('./Templates/SyncIntegration')));

  Navigator.addSettings(new EntitySettings(SynchronizationEntity, t => import('./Templates/Synchronization')));
  Navigator.addSettings(new EntitySettings(DynamicTaskScriptEntity, t => import('./Templates/DynamicTaskScript')));
  Constructor.registerConstructor(DynamicTaskScriptEntity, props => DynamicTaskScriptEntity.New({
    name: [getToString(props?.project), "Task Script"].notNull().join(" "),
    order: 0,
    ...props,
    eval: DynamicTaskScriptEval.New(),
  }));

  QuickLinks.registerQuickLink(BoardEntity, ctx => new QuickLinks.QuickLinkLink("Viewboard", () => "View Board", getBoardUrl(ctx.lite), { icon: "border-all", group: null, iconColor: "violet", color: "info" }));
  QuickLinks.registerQuickLink(TaskEntity, ctx => {
    return Finder.inDB(ctx.lite, TaskEntity.token(a => a.entity.project.entity).mixin(ProjectWorkingMixin).append(p => p.syncIntegration))
      .then(si => {
        if (si != null && si.synchronizationType == "TFS") {
          return new QuickLinks.QuickLinkLink("AzureDevOpsWorkItem", () => "Azure DevOps WorkItem",
            si.url + "/" + si.projectName + "/_workitems/edit/" + getToString(ctx.lite)?.between("-", " - "),
            { icon: "square-up-right", group: null, iconColor: "rgba(0, 120, 212, 1)", color: "primary", openInAnotherTab: true });
        }
        return undefined;
      })
  });

  AlertToast.icons[TaskAlert.NewTaskAssignedToYou.key!] = <FontAwesomeIcon icon="user-tag" color={green} />
  AlertToast.icons[TaskAlert.NewTaskCreatedForYou.key!] = <FontAwesomeIcon icon="list-check" color={green} />
  AlertToast.icons[TaskAlert.NoLongerAssignedToTask.key!] = <FontAwesomeIcon icon="user-tag" color={red} />
  AlertToast.icons[TaskAlert.YourTaskHasBeenModified.key!] = <FontAwesomeIcon icon="list-check" color={yellow} />
  AlertToast.icons[TaskAlert.YourTaskHasBeenMoved.key!] = <FontAwesomeIcon icon="hand-back-fist" color={violet} />
  AlertToast.icons[TaskAlert.YourTaskHasBeenReactivated.key!] = <FontAwesomeIcon icon="arrow-up" color={green} />
  AlertToast.icons[TaskAlert.YourTaskHasBeenDiscarded.key!] = <FontAwesomeIcon icon="arrow-down" color={red} />
  AlertToast.icons[TaskAlert.YourTaskHasBeenDeleted.key!] = <FontAwesomeIcon icon="list-check" color={red} />
  AlertToast.icons[TaskAlert.YourTaskPriorityChanged.key!] = <FontAwesomeIcon icon="list-check" color={violet} />

  AlertToast.icons[TaskAlert.NewTaskCreated.key!] = <FontAwesomeIcon icon="list-check" color={green} />
  AlertToast.icons[TaskAlert.TaskAssignedToChanged.key!] = <FontAwesomeIcon icon="user-tag" color={violet} />
  AlertToast.icons[TaskAlert.TaskHasBeenModified.key!] = <FontAwesomeIcon icon="list-check" color={yellow} />
  AlertToast.icons[TaskAlert.TaskHasBeenMoved.key!] = <FontAwesomeIcon icon="hand-back-fist" color={violet} />
  AlertToast.icons[TaskAlert.TaskHasBeenReactivated.key!] = <FontAwesomeIcon icon="arrow-up" color={green} />
  AlertToast.icons[TaskAlert.TaskHasBeenDiscarded.key!] = <FontAwesomeIcon icon="arrow-down" color={red} />
  AlertToast.icons[TaskAlert.TaskHasBeenDeleted.key!] = <FontAwesomeIcon icon="list-check" color={red} />
  AlertToast.icons[TaskAlert.TaskPriorityChanged.key!] = <FontAwesomeIcon icon="list-check" color={violet} />

  AlertToast.icons[AttachmentAlert.AttachmentCreated.key!] = <FontAwesomeIcon icon="paperclip" color={green} />
  AlertToast.icons[AttachmentAlert.AttachmentDeleted.key!] = <FontAwesomeIcon icon="paperclip" color={red} />

  AlertToast.icons[CommentAlert.CommentCreated.key!] = <FontAwesomeIcon icon="comment" color={green} />
  AlertToast.icons[CommentAlert.CommentModified.key!] = <FontAwesomeIcon icon="comment" color={yellow} />
  AlertToast.icons[CommentAlert.CommentDeleted.key!] = <FontAwesomeIcon icon="comment-slash" color={red} />

  registerToString(TaskEntity, t => t.isNew ? t.title : t.toStr ?? "");

  Widgets.onWidgets.push(ctx => {
    var entity = ctx.ctx.value;

    if (!entity.isNew)
      if (TaskEntity.isInstance(entity) || ColumnEntity.isInstance(entity))
        return <WorkingNotificationConfigWidget lite={toLite(entity)} />;

    return undefined;
  });

  Finder.registerPropertyFormatter(AccessTokenEntity.tryPropertyRoute(s => s.accessTokenType), new Finder.CellFormatter((a, ctx) => {
    if (!a)
      return undefined;

    var ic = findIconDefinition({
      prefix: 'fab',
      iconName: a == 'Confluence' ? "confluence" : a == 'JIRA' ? 'jira' : a == 'TFS' ? 'cloud' : 'question'
    });
    return (<span > <SyncTypeIcon syncType={a} />&nbsp; {AccessTokenType.niceToString(a)} </span>);
  }, false));


  var boardGroup: QuickLinks.QuickLinkGroup = {
    color: "info",
    name: "Boards",
    icon: "border-all",
    title: (links) => "View Boards " + links.length,
    text: links => "View Boards " + links.length,
  };

  QuickLinks.registerQuickLink(ProjectEntity, ctx => {

    return Finder.fetchLites({
      queryName: BoardEntity,
      filterOptions: [{ token: BoardEntity.token(a => a.project), value: ctx.lite }],
    })
      .then(boards => boards.map(b => new QuickLinks.QuickLinkLink("Viewboard", () => getToString(b), getBoardUrl(b),
        { icon: "border-all", group: boards.length == 1 ? null : boardGroup, iconColor: "violet", color: "info", })));
  });

  QuickLinks.registerQuickLink(TaskEntity, ctx => {

    var columnPromise = ctx.widgetContext ?
      Promise.resolve(ctx.widgetContext.ctx.value.column) :
      Finder.inDB(ctx.lite, TaskEntity.token(t => t.column));

    return columnPromise.then(c => c == null ? [] : Finder.fetchLites({
      queryName: BoardEntity,
      filterOptions: [{ token: BoardEntity.token(a => a.entity.columns).any(), value: c }],
    })
      .then(boards => boards.map(b => new QuickLinks.QuickLinkLink("Viewboard", () => getToString(b), getBoardUrl(b),
        { icon: "border-all", group: boards.length == 1 ? null : boardGroup, iconColor: "violet", color: "info", }))));
  });

  Constructor.registerConstructor(TaskEntity, props => (props?.project ? Promise.resolve(props.project) : Finder.find(ProjectEntity, {
    title: TaskMessage.ProjectForNewTask.niceToString(),
    message: TaskMessage.PleaseSelectTheProjectForTheNewTask.niceToString(),
  }))
    .then(p => p && API.firstColumn(p).then(col => TaskEntity.New({
      state: "Active",
      project: p,
      column: col,
      ...props
    }))));

  Operations.addSettings(new EntityOperationSettings(BoardOperation.Discard, {
    hideOnCanExecute: true,
    color: "warning",
  }));

  Operations.addSettings(new EntityOperationSettings(BoardOperation.Reactivate, {
    hideOnCanExecute: true,
    color: "warning",
  }));

  var groupDeleteBoard: Operations.EntityOperationGroup = { text: () => symbolNiceName(BoardOperation.Delete), key: "Delete", color: "danger" };

  Operations.addSettings(new EntityOperationSettings(ColumnOperation.ArchiveAllTasks, {
    color: "warning",
    confirmMessage: (eoc) => TaskMessage.AreYouSureYouWantoToArchiveAllTheTasksIn0.niceToString(getToString(eoc.entity))
  }));

  Operations.addSettings(new EntityOperationSettings(BoardOperation.Delete, {
    group: groupDeleteBoard,
  }));
  Operations.addSettings(new EntityOperationSettings(BoardOperation.ArchiveTasksAndDeleteAll, {
    group: groupDeleteBoard,
  }));

  Operations.addSettings(new EntityOperationSettings(BoardOperation.CreateBoardFromProject, {
    isVisible: ctx => false,
  }));


  Operations.overrideEntitySettings(ITaskOperation.ExecuteAsync, {
    isVisible: ctx => !ProjectEntity.isInstance(ctx.entity),
    contextual: { isVisible: coc => !ProjectEntity.isLite(coc.context.lites[0]) }
  });

  Operations.overrideEntitySettings(ITaskOperation.ExecuteSync, {
    isVisible: ctx => !ProjectEntity.isInstance(ctx.entity),
    contextual: { isVisible: coc => !ProjectEntity.isLite(coc.context.lites[0]) }
  });


  var groupDeleteLabel: Operations.EntityOperationGroup = { text: () => symbolNiceName(LabelOperation.Delete), key: "Delete", color: "danger" };

  Operations.addSettings(new EntityOperationSettings(LabelOperation.Delete, {
    group: groupDeleteLabel,
  }));

  function getAlternativeLabel(label: Lite<LabelEntity>, project: Lite<ProjectEntity>) {
    return Finder.find({
      queryName: LabelEntity,
      filterOptions: [
        { token: LabelEntity.token(a => a.project), value: project },
        { token: LabelEntity.token(a => a.entity), operation: "DistinctTo", value: label },
      ]
    }, { message: `Please select an alternative for all the Tasks using the label '${getToString(label)}':` })
  }

  Operations.addSettings(new EntityOperationSettings(LabelOperation.DeleteWithAlternative, {
    group: groupDeleteLabel,
    commonOnClick: eoc => eoc.getEntity().then(e => getAlternativeLabel(toLite(e), e.project))
      .then(alt => alt && eoc.defaultClick(alt)),
  }));

  function getAlternativeTask(task: Lite<TaskEntity>, project: Lite<ProjectEntity>) {
    return Finder.find({
      queryName: TaskEntity,
      includeDefaultFilters: false,
      filterOptions: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
          filters: [
            { token: "Entity.ToString", operation: "Contains" },
            { token: "Entity.Id", operation: "EqualTo" },
            { token: TaskEntity.token(a => a.project.entity!.name), operation: "Contains" },
          ]
        },
        { token: TaskEntity.token(a => a.project), value: project, pinned: { active: "Checkbox_Checked", label: "Project " + getToString(project), column: 1 } },
        { token: TaskEntity.token(a => a.entity), operation: "DistinctTo", value: task },
      ]
    }, {
      message: <>
        Please select an alternative for all the <strong>WorkLogs, Attachments and Comments</strong> of the task <strong>{getToString(task)}</strong>:
        <br /><small>Note: Task Relationships and Transitions will be deleted</small>
      </>
    })
  }

  var groupDeleteLabel: Operations.EntityOperationGroup = { text: () => symbolNiceName(TaskOperation.Delete), key: "Delete", color: "danger" };

  Operations.addSettings(new EntityOperationSettings(TaskOperation.Delete, {
    group: groupDeleteLabel,
  }));

  Operations.addSettings(new EntityOperationSettings(TaskOperation.DeleteWithAlternative, {
    group: groupDeleteLabel,
    commonOnClick: eoc => eoc.getEntity().then(e => getAlternativeTask(toLite(e), e.project))
      .then(alt => alt && eoc.defaultClick(alt)),
  }));

  Operations.addSettings(new EntityOperationSettings(TaskOperation.ArchiveDiscard, {
    hideOnCanExecute: true,
    color: "warning",
  }));

  Operations.addSettings(new EntityOperationSettings(TaskOperation.ArchiveDone, {
    hideOnCanExecute: true,
    color: "success",
  }));

  Operations.addSettings(new EntityOperationSettings(TaskOperation.Move, {
    isVisible: () => false
  }));

  Operations.addSettings(new EntityOperationSettings(TaskOperation.ChangePriority, {
    isVisible: () => false
  }));

  Operations.addSettings(new EntityOperationSettings(TaskOperation.ChangeAssignedTo, {
    isVisible: () => false
  }));

  Operations.addSettings(new EntityOperationSettings(TaskOperation.CreateTaskFromTask, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: coc =>
        SelectorModal.chooseEnum(TaskRelationshipType)
          .then(tr => {
            tr && coc.defaultClick(tr)
          })

    }
  }));

  Finder.registerPropertyFormatter(TaskEntity.tryPropertyRoute(a => a.description), new Finder.CellFormatter((cell, ctx) => {
    return cell && <TaskHtmlViewer text={cell} />;
  }, true));

  Finder.registerPropertyFormatter(CommentEntity.tryPropertyRoute(a => a.text), new Finder.CellFormatter((cell, ctx) => {
    return cell && <TaskHtmlViewer text={cell} />;
  }, true));

  Finder.addSettings({
    queryName: LabelEntity,
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: "Entity.ToString", operation: "Contains" },
          { token: "Entity.Id", operation: "EqualTo" },
        ]
      },
      {
        pinned: { active: "WhenHasValue", column: 1 },
        token: LabelEntity.token(a => a.project),
      },
      {
        pinned: { label: TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
        token: LabelEntity.token(a => a.state),
        value: LabelState.value("Active"),
      }
    ]
  });

  Finder.addSettings({
    queryName: BoardEntity,
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: "Entity.ToString", operation: "Contains" },
          { token: "Entity.Id", operation: "EqualTo" },
        ]
      },
      {
        pinned: { active: "WhenHasValue", column: 1 },
        token: BoardEntity.token(a => a.project),
      },
      {
        pinned: { label: TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
        token: BoardEntity.token(a => a.state),
        value: BoardState.value("Active"),
      }
    ]
  });

  Finder.addSettings({
    queryName: TaskEntity,
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: "Entity.ToString", operation: "Contains" },
          { token: "Entity.Id", operation: "EqualTo" },
          { token: TaskEntity.token(a => a.project.entity!.name), operation: "Contains" },
        ]
      },
      {
        token: TaskEntity.token(t => t.project),
        pinned: { column: 1, active: "WhenHasValue" }
      },
      {
        token: TaskEntity.token(a => a.entity.labels).any().append(a => a.name),
        operation: "Contains",
        pinned: { column: 2, active: "WhenHasValue", label: () => LabelEntity.niceName() }
      },
      {
        pinned: { label: TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Unchecked", column: 3 },
        token: TaskEntity.token(a => a.state),
        value: TaskState.value("Active"),
      }
    ],
    hiddenColumns: [
      { token: TaskEntity.token(t => t.entity.alwaysOnTop) },
      { token: TaskEntity.token(t => t.entity).expression("DueDateState") },
    ],
    rowAttributes: (row, columns) => {
      const dueDateState = row.columns[columns.indexOf("Entity.DueDateState")] as DueDateState | null;

      const className = dueDateStateClass(dueDateState);

      return className ? { className: className } : undefined;
    },
    formatters: {
      "Title": new Finder.CellFormatter((cell, ctx) => {
        var alwaysOnTop = ctx.row.columns[ctx.columns.indexOf(TaskEntity.token(t => t.entity.alwaysOnTop).toString())] as boolean;
        return <span>{alwaysOnTop && <FontAwesomeIcon icon="star" color="gold" className="me-1" />}{cell}</span>
      }, true)
    }
  });

  Finder.formatRules.push({
    name: "TaskCode",
    isApplicable: qt => qt.key == "TaskCode",
    formatter: qt => new Finder.CellFormatter((cell, ctx) => cell == null ? "" : <span style={{ whiteSpace: "nowrap" }}>{cell}</span>, false)
  });

  var migrateGroup: Operations.EntityOperationGroup = { key: "Migrate", text: () => TaskMessage.Migrate.niceToString() };

  Operations.addSettings(new EntityOperationSettings(TaskOperation.Reactivate, {
    hideOnCanExecute: true,
    color: "warning",
    commonOnClick: eoc => eoc.getEntity().then(e => findColumn(e.project))
      .then(c => c && eoc.defaultClick(c)),
    contextualFromMany: {
      onClick: coc => findColumn(coc.getValueFromSearchControl(TaskEntity.token(a => a.project))!)
        .then(c => c && coc.defaultClick(c))
    }
  }));


  Operations.addSettings(new EntityOperationSettings(SynchronizationOperation.Sync, {
    isVisible: eoc => false,
    onClick: eoc =>
      API.getSyncState(eoc.entity.id!).then(state => {
        if (state) {
          return MessageModal.show({ title: "Already running", message: "Looks like Sync is already running in the background. Open progressbar?", buttons: "yes_no" })
            .then(a => {
              if (a != "yes")
                return;

              return ProgressModal.show(toLite(eoc.entity))
                .then(() => Finder.getResultTable({
                  queryName: SynchronizationEntity,
                  filterOptions: [{ token: SynchronizationEntity.token(a => a.project), value: eoc.entity }],
                  orderOptions: [{ token: SynchronizationEntity.token(a => a.id), orderType: "Descending" }],
                  pagination: { mode: "Firsts", elementsPerPage: 1 }
                }))
                .then(rt => rt.rows.length == 0 ? undefined : Navigator.toEntityPack(rt.rows[0].entity!)
                  .then(pack => {
                    if (eoc.onConstructFromSuccess) {
                      return eoc.onConstructFromSuccess(pack as EntityPack<SynchronizationEntity>);
                    } else {
                      Operations.notifySuccess();
                      return Navigator.createNavigateOrTab(pack as EntityPack<SynchronizationEntity>, eoc.event!);
                    }
                  }));
            });
        }
        else {

          var closeRef = React.createRef<{ close: () => void }>();
          var progressPromise = ProgressModal.show(toLite(eoc.entity), closeRef);

          return Operations.API.constructFromLite(toLite(eoc.entity), eoc.operationInfo.key)
            .then(pack => {
              closeRef.current!.close();
              return progressPromise.then(() => {

                if (eoc.onConstructFromSuccess) {
                  return eoc.onConstructFromSuccess(pack);
                } else {
                  Operations.notifySuccess();
                  return Navigator.createNavigateOrTab(pack, eoc.event!);
                }
              })
            })
            .catch(e => {
              closeRef.current!.close();
              return progressPromise.then(() => {
                if (e instanceof ServiceError && e.httpError.exceptionType.contains("OperationCanceledException")) {
                  return;
                }
                throw e;
              });
            });
        }
      })
  }));

  function findColumn(project: Lite<ProjectEntity>) {
    return Finder.find({ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(a => a.project), value: project }] });
  }
  function findUsers(task: TaskEntity, user: Lite<UserEntity>) {

    return Finder.findMany({
      queryName: UserEntity, filterOptions: [
        { token: UserEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: task.project },
        { token: UserEntity.token(a => a.entity), operation: "DistinctTo", value: user },
      ]
    });
  }
}

export function getTaskAutocompleteConfig(fo: FindOptions | null | undefined, minLength?: number): FindOptionsAutocompleteConfig {
  return new FindOptionsAutocompleteConfig({
    ...fo ?? { queryName: TaskEntity },
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: TaskEntity.token(a => a.project) },
      { token: TaskEntity.token(a => a.entity.alwaysOnTop) }
    ],
    includeDefaultFilters: true,
  }, {
    minLength: minLength,
    count: 10,
    requiresInitialLoad: true,
    customRenderItem: (row, table, hl) => <span style={{ wordBreak: "break-all" }} title={getToString(row.entity) + " (" + getToString(row.columns[0] as Lite<ProjectEntity>) + ")"}>
      {row.columns[1] && <FontAwesomeIcon icon="star" color="gold" className="me-1" />}
      <u>{hl.highlight(getToString(row.entity)!.before(" - "))}</u>{" "}
      {hl.highlight(getToString(row.entity)!.after(" - "))}{" "}
      <small className="badge bg-info">{hl.highlight(getToString(row.columns[0] as Lite<ProjectEntity>))}</small>
    </span>,
  })
}

export function SyncTypeIcon(p: { syncType: string }) {
  switch (p.syncType) {
    case 'Confluence': return (<FontAwesomeIcon icon={["fab", 'confluence']} color='#146ce2' title="Confluence" />);
    case 'JIRA': return (<FontAwesomeIcon icon={["fab", 'jira']} color="#2580f7" title="Jira" />);
    case 'TFS': return (<FontAwesomeIcon icon='cloud' color="#0071ca" title="Azure DevOps" />);
    default: return (<FontAwesomeIcon icon='question' />);
  }
}

export function getBoardUrl(b: Lite<BoardEntity>) {
  return `/board/${b.id}/${(getToString(b) || "").replace(/[^a-zA-Z0-9-_]/g, '')}`
}

export function dueDateStateClass(dds: DueDateState | null | undefined): string | undefined {
  if (dds == null)
    return undefined;

  if (dds == "OnTime")
    return "text-success";

  if (dds == "Warning")
    return "text-warning";

  if (dds == "Danger")
    return "text-danger";

  if (dds == "Overdue")
    return "text-danger";

  return undefined;
}

export const taskCardElements: ((ti: TaskInfo) => React.ReactElement | null | false | undefined)[] = [
    ti =>
        ti.hasDescription &&
        <li title={TaskEntity.nicePropertyName(t => t.description)}>
            <FontAwesomeIcon icon="align-left" />
        </li>
    ,
    ti =>
        ti.comments > 0 &&
        <li title={CommentEntity.nicePluralName()} >
            <FontAwesomeIcon icon="comments" /> <span>&nbsp;{ti.comments}</span>
        </li >
    ,

    ti =>
        ti.attachments > 0 &&
        <li title={AttachmentEntity.nicePluralName()} >
            <FontAwesomeIcon icon="paperclip" /> <span>&nbsp;{ti.attachments}</span>
        </li >
    ,
    ti =>
        Boolean(ti.dueDate) &&
        <li className={dueDateStateClass(ti.dueDateState)}
            title={TaskEntity.nicePropertyName(t => t.dueDate) + " " + DateTime.fromISO(ti.dueDate!).toFormat("DDD") + (ti.dueDateState ? (" (" + DueDateState.niceToString(ti.dueDateState) + ")") : "")} >
            <FontAwesomeIcon icon="clock" /> <span>&nbsp;{DateTime.fromISO(ti.dueDate!).toRelativeCalendar()}</span>
        </li >
    ,
    ti =>
        ti.subTasks.length > 0 &&
        <li className={"text-warning"} title={TaskMessage.ChildTasks.niceToString()} >
            <FontAwesomeIcon icon="clipboard-check" /> <span>
                {ti.subTasks.filter(a => a.state == "ArchivedDone" || a.inDoneColumn).length} / {ti.subTasks.filter(a => a.state == "Active" || a.state == "ArchivedDone").length}
            </span>
        </li >

];



export module API {

  export function board(boardId: string, onlyBillable: boolean | undefined): Promise<BoardInfo> {
    return ajaxGet<BoardInfo>({ url: "/api/board/" + boardId + "?" + QueryString.stringify({ onlyBillable }) }).then(bi => {

      bi.columns.forEach((c, k) => {
        c.tasks.forEach((t, j) => {
          t.hashCode = t.taskTicks ^
            ((t.assignedToTicks ?? 0) << 1) ^
            (t.comments << 4) ^
            // ask Olmo
            //((t.workHours * 100) << 4) ^
            (t.attachments << 10) ^
            ((t.firstImage?.fileLength ?? 0) << 20);

          t.labels.forEach((l, i) => t.hashCode ^= (l.labelTicks << (i % 32)));

        });
      });

      return bi;
    });
  }

  export function historyInfo(taskId: string): Promise<HistoryInfoUnion[]> {
    return ajaxGet({ url: "/api/historyinfo/" + taskId });
  }

  export function firstColumn(proj: Lite<ProjectEntity>): Promise<ColumnEntity> {
    return ajaxPost({ url: "/api/firstColumn" }, proj);
  }

  export function boards(): Promise<Array<Lite<BoardEntity>>> {
    return ajaxGet({ url: "/api/boards" });
  }


  export function getWorkItemTypes(projectId: string | number): Promise<string[]> {
    return ajaxGet({ url: `/api/getWorkItemTypes?` + QueryString.stringify({ projectId }) });
  }

  export function getSyncState(projectId: string | number): Promise<SyncState | null> {
    return ajaxGet({ url: `/api/syncState?` + QueryString.stringify({ projectId }) });
  }

  export function cancelSync(projectId: string | number): Promise<boolean> {
    return ajaxPost({ url: `/api/cancelSync?` + QueryString.stringify({ projectId }) }, null);
  }

  export function workingNotificationConfig(target: Lite<TaskEntity | ColumnEntity>): Promise<WorkingNotificationResult> {
    return ajaxPost({ url: `/api/workingNotificationConfig` }, target);
  }

  export function boardNotificationConfig(board: Lite<BoardEntity>): Promise<BoardNotificationResult> {
    return ajaxPost({ url: `/api/boardNotificationConfig` }, board);
  }

  export function changeWorkingNotificationConfig(target: Lite<TaskEntity | ColumnEntity>): Promise<void> {
    return ajaxPost({ url: `/api/changeWorkingNotificationConfig` }, target);
  }

  export function translateComment(text: string): Promise<string | null> {
    return ajaxPost({ url: `/api/workLogs/translateComment` }, text);
  }
}

export interface BoardNotificationResult {
  project: WorkingNotificationResult;
  columns: { [columnId: number]: WorkingNotificationResult };
}

export interface WorkingNotificationResult {
  overriden: boolean;
  receiveNotifications: boolean;
}

export interface SyncState {
  lastAction: string | null;
  taskCount: number;
  taskPos: number;
}

export interface HistoryInfo {
  entity: Lite<Entity>;
  user: Lite<UserEntity>;
  creationDate: string;
  notificationType: NotificationType
}

export type HistoryInfoUnion = AttachmentInfo | CommentInfo | TaskTransitionInfo;

export interface CommentInfo extends HistoryInfo {
  notificationType: "Commented";
  text: string;
}

export interface AttachmentInfo extends HistoryInfo {
  notificationType: "Attached";
  file: FilePathEmbedded;
  type: AttachmentType;
}

export interface TaskTransitionInfo extends HistoryInfo {
  notificationType: "Created" | "Moved" | "Done" | "Discarded" | "Unarchived" | "Modified";
  from: Lite<ColumnEntity>;
  to: Lite<ColumnEntity>;
  toPosition?: number;
  fromPosition?: number;
}

export interface TaskInfo {
  lite: Lite<TaskEntity>;
  route: string;
  taskCode: string;
  title: string;
  dueDate?: string;
  dueDateState?: DueDateState;
  hasDescription: boolean;
  comments: number;
  attachments: number;
  subTasks: Array<SubTaskInfo>;
  firstImage?: FilePathEmbedded;
  labels: Array<LabelInfo>;
  assignedTo?: Lite<UserEntity>;
  priority?: TaskPriority;
  taskTicks: number;
  assignedToTicks?: number;
  hashCode: number; //Calculated
}

export interface SubTaskInfo {
  lite: Lite<TaskEntity>;
  state: TaskState;
  inDoneColumn: boolean;
}

export interface ColumnInfo {
  lite: Lite<ColumnEntity>;
  name: string;
  archiveTasksOlderThan: number | null;
  assignedToMandatory: boolean;
  tasks: Array<TaskInfo>;
}

export interface LabelInfo {
  lite: Lite<LabelEntity>;
  labelType: Lite<LabelTypeEntity>;
  labelTicks: number;
  color?: string;
}

export interface BoardInfo {
  lite: Lite<BoardEntity>;
  project: Lite<ProjectEntity>;
  name: string;
  columns: Array<ColumnInfo>;
  complexTaskCreate: boolean;
  hidePriority: boolean;
}


export module TFS_API {
  export function tfsProjects(user: Lite<UserEntity>): Promise<TFSProjects> {
    return ajaxPost({ url: `/api/tfsProjects`, avoidNotifyPendingRequests: true }, user);
  }

  export function tfsCommits(request: TFSCommitsRequest, signal: AbortSignal): Promise<TFSGitCommit[]> {
    return ajaxPost({ url: `/api/tfsCommits`, signal }, request);
  }

}

export interface TFSProjects {
  emailAddress: string;
  projectGuids: { [guid: string]: number };
}

export interface TFSCommitsRequest {
  commiterEmail: string;
  date: string;
  projectGuid: string;
  fromRepo: number;
  numRepos: number;
}

export interface TFSGitCommit {
  comment: string;
  project: string;
  repository: string;
  remoteUrl: string;
  changes: { [changeType: string]: number }
  date: string;
}


export module MS_API {
  export function getEvents(request: EventsRequest, signal: AbortSignal): Promise<OutlookEvent[]> {
    return ajaxPost({ url: `/api/events`, signal }, request);
  }

  export function getRangeEvents(request: RangeEventsRequest, signal: AbortSignal): Promise<OutlookEvent[]> {
    return ajaxPost({ url: `/api/rangeEvents`, signal }, request);
  }
}

export interface OutlookEvent {
  id: string;
  seriesMasterId: string | null;
  iCalUId: string | null;
  subject: string;
  start: string;
  end: string;
  isFullDay: boolean;
  webLink: string;
  isCancelled: boolean | null;
  attendees: { emailAddress: string, name: string }[];
}

export interface EventsRequest {
  authToken: string;
  date: string;
}

export interface RangeEventsRequest {
  authToken: string;
  start: string;
  end: string;
}
