import * as React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { ajaxPost, ajaxGet } from '@framework/Services';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationSettings, EntityOperationGroup } from '@framework/Operations'
import {
  BoardEntity, TaskEntity, ColumnEntity, TaskLabelEntity, NotificationType, AttachmentType, TaskOperation, 
  TaskRelationshipType, TaskLabelTypeEntity, TaskMessage, BoardOperation, ColumnOperation, SyncIntegrationEmbedded,
  TaskLabelOperation, TaskState, CommentEntity, AttachmentEntity, TaskAlert, AttachmentAlert,
  CommentAlert, TaskLabelState, BoardState, TaskPriority, DueDateState, DynamicTaskScriptEntity, DynamicTaskScriptEval,
  TaskLabelLiteModel, TaskLabelMessage,
  BoardMessage, ChildDomainLabelOperation, ChildDomainLabelEntity,
} from './Meros.Tasks'
import { ImportComponent } from '@framework/ImportComponent'
import { Lite, Entity, toLite, getToString, SearchMessage, registerToString, liteKey, newMListElement } from '@framework/Signum.Entities';
import { FilePathEmbedded } from '@extensions/Signum.Files/Signum.Files';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { QuickLinkClient, QuickLinkLink, QuickLinkGroup } from '@framework/QuickLinkClient';
import SelectorModal from '@framework/SelectorModal';
import MessageModal from '@framework/Modals/MessageModal';
import { symbolNiceName } from '@framework/Reflection';
import { QueryString } from '@framework/QueryString';
import { ITaskOperation } from '@extensions/Signum.Scheduler/Signum.Scheduler';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FindOptionsAutocompleteConfig } from '@framework/Lines';
import { FindOptions, SearchValue } from '@framework/Search';
import { Color } from '@framework/Basics/Color';
import { TaskHtmlViewer } from './Templates/TaskHtmlEditor';
import * as Widgets from '@framework/Frames/Widgets';
import WorkingNotificationConfigWidget from './Templates/WorkingNotificationConfigWidget';
import { ProjectClient, SyncTypeIcon } from '../Meros.Project/ProjectClient'
import { IDomainEntity, ProjectEntity } from '../Meros.Project/Meros.Project';
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'

export namespace TasksClient {
  
  export const defaultGray = "rgb(248, 249, 250)";

  function getDueDateRemainingText(dueDateIso: string): string {
    const due = DateTime.fromISO(dueDateIso).startOf("day");
    const today = DateTime.local().startOf("day");

    const days = Math.floor(due.diff(today, "days").days);

    if (days < 0)
      return TaskMessage.Overdue.niceToString();

    if (days < 7)
      return TaskMessage._0Days.niceToString(days);

    const weeks = Math.floor(days / 7);
    const remainingDays = days % 7;

    return TaskMessage._0Weeks1Days.niceToString(weeks, remainingDays);
  }
  
  export function start(options: { routes: RouteObject[] }): void {

    ChangeLogClient.registerChangeLogModule("Meros.Task", () => import("./Changelog"));


    options.routes.push({ path: "/board/:domainKey/:boardId/:boardName?", element: <ImportComponent onImport={() => import("./Board/BoardPage")} /> });
    Navigator.addSettings(new EntitySettings(BoardEntity, b => import('./Templates/Board')));
    Navigator.addSettings(new EntitySettings(TaskEntity, t => import('./Templates/Task'), {
      modalSize: "xl",
      autocomplete: fo => getTaskAutocompleteConfig(fo, undefined)
    }));
    Navigator.addSettings(new EntitySettings(CommentEntity, t => import('./Templates/Comment')));

    Navigator.addSettings(new EntitySettings(AttachmentEntity, undefined, { isReadOnly: true }));
    Navigator.addSettings(new EntitySettings(ColumnEntity, t => import('./Templates/Column')));

    Navigator.addSettings(new EntitySettings(TaskLabelEntity, t => import('./Templates/TaskLabel'), {
      renderLite: (lite, hl) => {
        if (TaskLabelLiteModel.isInstance(lite.model)) {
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

    Navigator.addSettings(new EntitySettings(DynamicTaskScriptEntity, t => import('./Templates/DynamicTaskScript')));
    Constructor.registerConstructor(DynamicTaskScriptEntity, props => DynamicTaskScriptEntity.New({
      name: [getToString(props?.domain), "Task Script"].notNull().join(" "),
      order: 0,
      ...props,
      eval: DynamicTaskScriptEval.New(),
    }));

    QuickLinkClient.registerQuickLink(BoardEntity, new QuickLinkLink("Viewboard", () => BoardMessage.ViewBoard.niceToString(), async ctx => getBoardUrl(ctx.lite, ctx.widgetContext?.ctx.value.domain ?? (await Finder.inDB(ctx.lite, BoardEntity.token(a => a.domain)))!),
      { icon: "border-all", group: null, iconColor: "ProjectClient.violet", color: "info" }));

    AlertToast.icons[TaskAlert.NewTaskAssignedToYou.key!] = <FontAwesomeIcon aria-hidden={true} icon="user-tag" color={ProjectClient.green} />
    AlertToast.icons[TaskAlert.NewTaskCreatedForYou.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.green} />
    AlertToast.icons[TaskAlert.NoLongerAssignedToTask.key!] = <FontAwesomeIcon aria-hidden={true} icon="user-tag" color={ProjectClient.red} />
    AlertToast.icons[TaskAlert.YourTaskHasBeenModified.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.yellow} />
    AlertToast.icons[TaskAlert.YourTaskHasBeenMoved.key!] = <FontAwesomeIcon aria-hidden={true} icon="hand-back-fist" color={ProjectClient.violet} />
    AlertToast.icons[TaskAlert.YourTaskHasBeenReactivated.key!] = <FontAwesomeIcon aria-hidden={true} icon="arrow-up" color={ProjectClient.green} />
    AlertToast.icons[TaskAlert.YourTaskHasBeenDiscarded.key!] = <FontAwesomeIcon aria-hidden={true} icon="arrow-down" color={ProjectClient.red} />
    AlertToast.icons[TaskAlert.YourTaskHasBeenDeleted.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.red} />
    AlertToast.icons[TaskAlert.YourTaskPriorityChanged.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.violet} />

    AlertToast.icons[TaskAlert.NewTaskCreated.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.green} />
    AlertToast.icons[TaskAlert.TaskAssignedToChanged.key!] = <FontAwesomeIcon aria-hidden={true} icon="user-tag" color={ProjectClient.violet} />
    AlertToast.icons[TaskAlert.TaskHasBeenModified.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.yellow} />
    AlertToast.icons[TaskAlert.TaskHasBeenMoved.key!] = <FontAwesomeIcon aria-hidden={true} icon="hand-back-fist" color={ProjectClient.violet} />
    AlertToast.icons[TaskAlert.TaskHasBeenReactivated.key!] = <FontAwesomeIcon aria-hidden={true} icon="arrow-up" color={ProjectClient.green} />
    AlertToast.icons[TaskAlert.TaskHasBeenDiscarded.key!] = <FontAwesomeIcon aria-hidden={true} icon="arrow-down" color={ProjectClient.red} />
    AlertToast.icons[TaskAlert.TaskHasBeenDeleted.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.red} />
    AlertToast.icons[TaskAlert.TaskPriorityChanged.key!] = <FontAwesomeIcon aria-hidden={true} icon="list-check" color={ProjectClient.violet} />

    AlertToast.icons[AttachmentAlert.AttachmentCreated.key!] = <FontAwesomeIcon aria-hidden={true} icon="paperclip" color={ProjectClient.green} />
    AlertToast.icons[AttachmentAlert.AttachmentDeleted.key!] = <FontAwesomeIcon aria-hidden={true} icon="paperclip" color={ProjectClient.red} />

    AlertToast.icons[CommentAlert.CommentCreated.key!] = <FontAwesomeIcon aria-hidden={true} icon="comment" color={ProjectClient.green} />
    AlertToast.icons[CommentAlert.CommentModified.key!] = <FontAwesomeIcon aria-hidden={true} icon="comment" color={ProjectClient.yellow} />
    AlertToast.icons[CommentAlert.CommentDeleted.key!] = <FontAwesomeIcon aria-hidden={true} icon="comment-slash" color={ProjectClient.red} />

    registerToString(TaskEntity, t => t.isNew ? t.title : t.toStr ?? "");

    Widgets.onWidgets.push(ctx => {
      var entity = ctx.ctx.value;

      if (!entity.isNew)
        if (TaskEntity.isInstance(entity) || ColumnEntity.isInstance(entity))
          return <WorkingNotificationConfigWidget lite={toLite(entity)} />;

      return undefined;
    });

    var boardGroup: QuickLinkGroup = {
      color: "info",
      name: "Boards",
      icon: "border-all",
      title: (links) => BoardMessage.ViewBoard.niceToString() +' ' + links.length,
      text: links => BoardMessage.ViewBoard.niceToString() + ' ' + links.length,
    };

    QuickLinkClient.registerDynamicQuickLink(ProjectEntity, ctx => {

      return Finder.fetchLites({
        queryName: BoardEntity,
        filterOptions: [{ token: BoardEntity.token(a => a.domain), value: ctx.lite }],
      })
        .then(boards => boards.map(b => new QuickLinkLink("Viewboard", () => getToString(b), ctx => getBoardUrl(b, ctx.lite),
          { icon: "border-all", group: boards.length == 1 ? null : boardGroup, iconColor: "ProjectClient.violet", color: "info", })));
    });

    QuickLinkClient.registerDynamicQuickLink(TaskEntity, async ctx => {

      var c = ctx.widgetContext ?
        ctx.widgetContext.ctx.value.column :
        await Finder.inDB(ctx.lite, TaskEntity.token(t => t.column));

      var proj = ctx.widgetContext ?
        ctx.widgetContext.ctx.value.domain :
        await Finder.inDB(ctx.lite, TaskEntity.token(t => t.domain));

      if (c == null || proj == null)
        return [];

      var boards = await Finder.fetchLites({
        queryName: BoardEntity,
        filterOptions: [{ token: BoardEntity.token(a => a.entity.columns).any(), value: c }],
      });


      return boards.map(b => new QuickLinkLink("Viewboard", () => getToString(b), () => getBoardUrl(b, proj!),
        {
          icon: "border-all",
          group: boards.length == 1 ? null : boardGroup,
          iconColor: "ProjectClient.violet",
          color: "info",
        }));
    });

    Constructor.registerConstructor(BoardEntity, props => (props?.domain ? Promise.resolve(props.domain) :
      Finder.find(ProjectEntity))
      .then(p => {
        if (!p)
          return;
        var board = BoardEntity.New({
          state: "Active",
          domain: p,
          ...props
        });
        board.columns.push(newMListElement(ColumnEntity.New({ name: 'To Do', taskState: 'Open' })));
        board.columns.push(newMListElement(ColumnEntity.New({ name: 'In Progress', taskState: 'InProgress' })));
        board.columns.push(newMListElement(ColumnEntity.New({ name: 'Done', taskState: 'Done' })));
        return board;
      }));

    Constructor.registerConstructor(TaskEntity, props => (props?.domain ? Promise.resolve(props.domain) : Finder.find(ProjectEntity, {
      title: TaskMessage.ProjectForNewTask.niceToString(),
      message: TaskMessage.PleaseSelectTheProjectForTheNewTask.niceToString(),
    }))
      .then(p => p && TaskEntity.New({
        state: "Open",
        domain: p,
        ...props
      })));
  
    Operations.addSettings(new EntityOperationSettings(BoardOperation.Discard, {
      hideOnCanExecute: true,
      color: "warning",
    }));
  
    Operations.addSettings(new EntityOperationSettings(BoardOperation.Reactivate, {
      hideOnCanExecute: true,
      color: "warning",
    }));
  
    var groupDeleteBoard: EntityOperationGroup = { text: () => symbolNiceName(BoardOperation.Delete), key: "Delete", color: "danger" };
  
    Operations.addSettings(new EntityOperationSettings(ColumnOperation.ArchiveAllTasks, {
      color: "warning",
      confirmMessage: (eoc) => TaskMessage.AreYouSureYouWantoToArchiveAllTheTasksIn0.niceToString(getToString(eoc.entity))
    }));
  
    Operations.addSettings(new EntityOperationSettings(BoardOperation.Delete, {
      group: groupDeleteBoard,
    }));
    Operations.addSettings(new EntityOperationSettings(BoardOperation.ArchiveTasksAndDelete, {
      group: groupDeleteBoard,
    }));
  
    Operations.addSettings(new EntityOperationSettings(BoardOperation.CreateBoardFromProject, {
      isVisible: ctx => false,
    }));
  
    Operations.overrideEntitySettings(ITaskOperation.ExecuteSync, {
      isVisible: ctx => !ProjectEntity.isInstance(ctx.entity),
      contextual: { isVisible: coc => !ProjectEntity.isLite(coc.context.lites[0]) }
    });
  
    var groupDeleteLabel: EntityOperationGroup = { text: () => symbolNiceName(TaskLabelOperation.Delete), key: "Delete", color: "danger" };
  
    Operations.addSettings(new EntityOperationSettings(TaskLabelOperation.Delete, {
      group: groupDeleteLabel,
      commonOnClick: async oc => {
        const fo: FindOptions = {
          queryName: TaskEntity,
          includeDefaultFilters: false,
          filterOptions: [
            { token: TaskEntity.token(a => a.entity.labels).any(), value: oc.getLite() }
          ]
        };

        var value = await Finder.getQueryValue(fo.queryName, fo.filterOptions!.notNull());

        if (value > 0) {
          var btn = await MessageModal.show({
            title: TaskMessage.LabelInUse.niceToString(),
            message:
              <div>
                <p>{TaskMessage.ThisLabelIsUsedIn0Tasks.niceToString().formatHtml(<SearchValue findOptions={fo} initialValue={value} badgeColor="danger" />)}
                </p>
                <p>{TaskMessage.DoYouStillWantToRemoveTheLabel.niceToString()}
                </p>
              </div>,
            buttons: "yes_no"
          });

          if (btn != "yes")
            return;
        }

        return oc.defaultClick();
      }
    }));

    function getAlternativeLabel(label: Lite<TaskLabelEntity>, domain: Lite<IDomainEntity>) {
      return Finder.find({
        queryName: TaskLabelEntity,
        filterOptions: [
          { token: TaskLabelEntity.token(a => a.domain), value: domain },
          { token: TaskLabelEntity.token(a => a.entity), operation: "DistinctTo", value: label },
        ]
      }, { message: `Please select an alternative for all the Tasks using the label '${getToString(label)}':` })
    }
  
    Operations.addSettings(new EntityOperationSettings(TaskLabelOperation.DeleteWithAlternative, {
      group: groupDeleteLabel,
      commonOnClick: eoc => eoc.getEntity().then(e => getAlternativeLabel(toLite(e), e.domain))
        .then(alt => alt && eoc.defaultClick(alt)),
    }));

    Operations.addSettings(new EntityOperationSettings(ChildDomainLabelOperation.AssignToParentLabel, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        hideOnCanExecute: true,
        icon: "tags",
        color: "primary",
        onClick: async coc => {
          const domainLite = coc.getLite();
          const parent = await ProjectClient.API.getParent(domainLite);

          // Get already assigned labels to exclude them
          const assignedLabels = await Finder.getResultTableTyped({
            queryName: ChildDomainLabelEntity,
            filterOptions: [
              { token: ChildDomainLabelEntity.token(a => a.child), value: domainLite }
            ]
          }, {
            label: ChildDomainLabelEntity.token(a => a.label)
          });

          const labelLites = assignedLabels.map(row => row.label);

          const label = await Finder.find({
            queryName: TaskLabelEntity,
            filterOptions: [
              { token: TaskLabelEntity.token(a => a.domain), value: parent, frozen: true },
              { token: TaskLabelEntity.token(a => a.state), value: TaskLabelState.value("Active"), frozen: true },
              labelLites.length > 0 ? { token: TaskLabelEntity.token(a => a.entity), operation: "IsNotIn" as any, value: labelLites, frozen: true } : undefined,
            ]
          }, { 
            message: TaskLabelMessage.SelectLabelFromParentDomain0ToAssignTo1.niceToString(getToString(parent!), getToString(domainLite))
          });

          if (label)
            coc.defaultClick(label);
        }
      }
    }));

    Operations.addSettings(new EntityOperationSettings(ChildDomainLabelOperation.RemoveAssignedLabel, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        hideOnCanExecute: true,
        icon: "tag",
        iconColor: "danger",
        onClick: async coc => {
          const domainLite = coc.getLite();

          const label = await Finder.find({
            queryName: ChildDomainLabelEntity,
            filterOptions: [
              { token: ChildDomainLabelEntity.token(a => a.child), value: domainLite, frozen: true },
            ],
            columnOptions: [
              { token: ChildDomainLabelEntity.token(a => a.label) }
            ],
            columnOptionsMode: "ReplaceAll"
          }, { 
            message: TaskLabelMessage.SelectLabelToRemoveFrom0.niceToString(getToString(domainLite))
          });

          if (label) {
            coc.defaultClick(label);
          }
        }
      }
    }));


    function getAlternativeTask(task: Lite<TaskEntity>, domain: Lite<IDomainEntity>) {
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
              { token: TaskEntity.token(a => a.domain.entity).cast(ProjectEntity).append(p => p.name), operation: "Contains" },
            ]
          },
          { token: TaskEntity.token(a => a.domain), value: domain, pinned: { active: "Checkbox_Checked", label: "Project " + getToString(domain), column: 1 } },
          { token: TaskEntity.token(a => a.entity), operation: "DistinctTo", value: task },
        ]
      }, {
        message: <>
          Please select an alternative for all the <strong>WorkLogs, Attachments and Comments</strong> of the task <strong>{getToString(task)}</strong>:
          <br /><small>Note: Task Relationships and Transitions will be deleted</small>
        </>
      })
    }
  
    var groupDeleteLabel: EntityOperationGroup = { text: () => symbolNiceName(TaskOperation.Delete), key: "Delete", color: "danger" };
  
    Operations.addSettings(new EntityOperationSettings(TaskOperation.Delete, {
      group: groupDeleteLabel,
    }));
  
    Operations.addSettings(new EntityOperationSettings(TaskOperation.DeleteWithAlternative, {
      group: groupDeleteLabel,
      commonOnClick: eoc => eoc.getEntity().then(e => getAlternativeTask(toLite(e), e.domain))
        .then(alt => alt && eoc.defaultClick(alt)),
    }));
  
    Operations.addSettings(new EntityOperationSettings(TaskOperation.Reject, {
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
      queryName: TaskLabelEntity,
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
          token: TaskLabelEntity.token(a => a.domain),
        },
        {
          pinned: { label: () => TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
          token: TaskLabelEntity.token(a => a.state),
          value: TaskLabelState.value("Active"),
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
          token: BoardEntity.token(a => a.domain),
        },
        {
          pinned: { label: () => TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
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
            { token: TaskEntity.token(a => a.domain.entity).cast(ProjectEntity).append(p => p.name), operation: "Contains" },
          ]
        },
        {
          token: TaskEntity.token(t => t.domain),
          pinned: { column: 1, active: "WhenHasValue" }
        },
        {
          token: TaskEntity.token(a => a.entity.labels).any().append(a => a.name),
          operation: "Contains",
          pinned: { column: 2, active: "WhenHasValue", label: () => TaskLabelEntity.niceName() }
        },
        {
          pinned: { label: () => TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 3 },
          token: TaskEntity.token(a => a.state),
          operation: 'IsIn',
          value: [TaskState.value("Open"), TaskState.value('InProgress')],
        }
      ],
      hiddenColumns: [

        { token: TaskEntity.token(t => t.entity.state) },
        { token: TaskEntity.token(t => t.entity).expression("DueDateState") },
      ],
      rowAttributes: (row, sc) => {
        const dueDateState = sc.tryGetRowValue(row, TaskEntity.token(a => a.entity).expression<DueDateState>("DueDateState"));

        const className = dueDateState != null && dueDateStateClass(dueDateState.value);
  
        return className ? { className: className } : undefined;
      },
    });
  
    Finder.formatRules.push({
      name: "TaskCode",
      isApplicable: qt => qt.key == "TaskCode",
      formatter: qt => new Finder.CellFormatter((cell, ctx) => cell == null ? "" : <span style={{ whiteSpace: "nowrap" }}>{cell}</span>, false)
    });
  
    Operations.addSettings(new EntityOperationSettings(TaskOperation.Reactivate, {
      hideOnCanExecute: true,
      color: "warning",
      commonOnClick: eoc => eoc.getEntity().then(e => findColumn(e.domain))
        .then(c => c && eoc.defaultClick(c)),
      contextualFromMany: {
        onClick: coc => findColumn(coc.getValueFromSearchControl(TaskEntity.token(a => a.domain))!)
          .then(c => c && coc.defaultClick(c))
      }
    }));
  
    function findColumn(project: Lite<IDomainEntity>) {
      return Finder.find({ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(a => a.board.entity!.domain), value: project }] });
    }
  
    taskCardElements.clear();
    taskCardElements.push(
      ti =>
        ti.hasDescription &&
        <li title={TaskEntity.nicePropertyName(t => t.description)}>
          <FontAwesomeIcon aria-hidden={true} icon="align-left" />
        </li>
      ,
      ti =>
        ti.comments > 0 &&
        <li title={CommentEntity.nicePluralName()} >
          <FontAwesomeIcon aria-hidden={true} icon="comments" /> <span>&nbsp;{ti.comments}</span>
        </li >
      ,
  
      ti =>
        ti.attachments > 0 &&
        <li title={AttachmentEntity.nicePluralName()} >
          <FontAwesomeIcon aria-hidden={true} icon="paperclip" /> <span>&nbsp;{ti.attachments}</span>
        </li >
      ,
      ti =>
        Boolean(ti.dueDate) &&
        <li className={dueDateStateClass(ti.dueDateState)}
          title={TaskEntity.nicePropertyName(t => t.dueDate) + " " + DateTime.fromISO(ti.dueDate!).toFormat("DDD") + (ti.dueDateState ? (" (" + DueDateState.niceToString(ti.dueDateState) + ")") : "")} >
          <FontAwesomeIcon aria-hidden={true} icon="clock" /> <span>&nbsp;{getDueDateRemainingText(ti.dueDate!)}</span>
        </li >
      ,
      ti =>
        ti.subTasks.length > 0 &&
        <li className={"text-warning"} title={TaskMessage.ChildTasks.niceToString()} >
            <FontAwesomeIcon aria-hidden={true} icon="clipboard-check" /> <span>
              {ti.subTasks.filter(a => a.state == "ArchivedDone" || a.inDoneColumn).length} / {ti.subTasks.filter(a => a.state != "Rejected").length}
          </span>
        </li >
    );
  }
  
  export function getTaskAutocompleteConfig(fo: FindOptions | null | undefined, minLength?: number): FindOptionsAutocompleteConfig {
    return new FindOptionsAutocompleteConfig({
      ...fo ?? { queryName: TaskEntity },
      columnOptionsMode: "ReplaceAll",
      columnOptions: [
        { token: TaskEntity.token(a => a.domain) },
        { token: TaskEntity.token(a => a.entity.state) }
      ],
      includeDefaultFilters: true,
    }, {
      minLength: minLength,
      count: 10,
      requiresInitialLoad: true,
      customRenderItem: (row, table, hl) => {
        var closed = row.columns[1] != TaskState.value('Open') && row.columns[1] != TaskState.value('InProgress');
        return (
          <span style={{ wordBreak: "break-all", color: closed ? '#bbb' : undefined }} title={getToString(row.entity) + " (" + getToString(row.columns[0] as Lite<ProjectEntity>) + ")"}>
            <u>{hl.highlight(getToString(row.entity)!.before(" - "))}</u>{" "}
            {hl.highlight(getToString(row.entity)!.after(" - "))}{" "}
            <small className="badge bg-info">{hl.highlight(getToString(row.columns[0] as Lite<ProjectEntity>))}</small>
            {closed && <small> {TaskState.niceToString(row.columns[1])} </small>}
          </span>);
      },
    })
  }

  export function getBoardUrl(b: Lite<BoardEntity>, p: Lite<IDomainEntity>) {
    return `/board/${liteKey(p)}/${b.id}/${(getToString(b) || "").replace(/[^a-zA-Z0-9-_]/g, '')}`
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
  
  export const taskCardElements: ((ti: TaskInfo) => React.ReactElement | null | false | undefined)[] = [];
  
  function hashCode(s: string): number {
    var h = 0;
    for (let i = 0; i < s.length; i++)
      h = Math.imul(31, h) + s.charCodeAt(i) | 0;
  
    return h;
  }
  
  export module API {
  
    export function board(boardId: string, onlyBillable: boolean | undefined): Promise<BoardInfo> {
      return ajaxGet<BoardInfo>({ url: "/api/board/" + boardId + "?" + QueryString.stringify({ onlyBillable }) }).then(bi => {
  
        bi.columns.forEach((c, k) => {
          c.tasks.forEach((t, j) => {
            t.hashCode = hashCode(JSON.stringify({ ...t, firstImage: t.firstImage?.fileLength }));
  
          });
        });
  
        return bi;
      });
    }
  
    export function historyInfo(taskId: string): Promise<HistoryInfoUnion[]> {
      return ajaxGet({ url: "/api/historyinfo/" + taskId });
    }
  
    export function getWorkItemTypes(projectId: string | number): Promise<string[]> {
      return ajaxGet({ url: `/api/getWorkItemTypes?` + QueryString.stringify({ projectId }) });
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
  }
  
  export interface BoardNotificationResult {
    project: WorkingNotificationResult;
    columns: { [columnId: number]: WorkingNotificationResult };
  }
  
  export interface WorkingNotificationResult {
    overriden: boolean;
    receiveNotifications: boolean;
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
    createdFrom?: Lite<Entity>;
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
    lite: Lite<TaskLabelEntity>;
    labelType: Lite<TaskLabelTypeEntity>;
    labelTicks: number;
    color?: string;
  }
  
  export interface BoardInfo {
    lite: Lite<BoardEntity>;
    domain: Lite<IDomainEntity>;
    name: string;
    columns: Array<ColumnInfo>;
    complexTaskCreate: boolean;
    hidePriority: boolean;
    taskPool: Array<TaskInfo>;
  }
  
  
  export module TFS_API {
    export function tfsProjects(user: Lite<UserEntity>): Promise<TFSProjects> {
      return ajaxPost({ url: `/api/tfsProjects`, avoidNotifyPendingRequests: true }, user);
    }
  
    export function tfsCommits(request: TFSCommitsRequest, signal: AbortSignal): Promise<TFSGitCommit[]> {
      return ajaxPost({ url: `/api/tfsCommits`, signal }, request);
    }
  }


  export const TaskTypeIcon: { [createdFromType: string]: React.ReactNode } = {};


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
    export function getEvents(request: EventsRequest, signal: AbortSignal): Promise<ProjectClient.OutlookEvent[]> {
      return ajaxPost({ url: `/api/events`, signal }, request);
    }
  }
  
  export interface EventsRequest {
    authToken: string;
    date: string;
  }
}
