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
  BoardEntity, ProjectEntity, WorkLogEntity, TaskEntity, ColumnEntity, LabelEntity, NotificationType, AttachmentType,
  TaskOperation, CalendarModelEntiy, WorkLogOperation, WorkDayRequestModel, TaskRelationshipType,
  LabelTypeEntity, ProjectSplitModel, ProjectOperation, TaskActionEmbedded, TaskMessage, BoardOperation, ColumnOperation, SyncIntegrationEmbedded,
  LabelOperation, TaskState, CommentEntity, SynchronizationEntity, BillableChangeBehaviour, NewProjectModel, AttachmentEntity, NewBoardEmbedded,
  NewColumnEmbedded, NewOrderEmbedded, DayLogWarning, ProjectState, WorkLogMessage, ProjectAlert, TaskAlert, AttachmentAlert, CommentAlert, WorkLogAlert,
  LabelState, BoardState, TaskPriority, DueDateState, DynamicTaskScriptEntity, DynamicTaskScriptEval, LabelKind, ProjectMessage, PushConfluenceEmbedded, ProjectSynchronizationType, WorkLocationLogEntity, ProjectMemberOperation, ProjectMemberEntity, ExternalProjectMemberOperation, ExternalProjectMemberEntity, MissingMembersModel, UserQueryMixin, SpecialUserQueryPermission, LabelLiteModel, WorkLogBillingType, WorkLogReminderChangeEntity, WorkLogReminderEntity, SyncWorkPlanModel
} from './Agile360.Working'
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
import { ProgressModal } from './Templates/Project';
import { classes, ifError } from '@framework/Globals';
import { ITaskEntity, ITaskOperation } from '@extensions/Signum.Scheduler/Signum.Scheduler';
import { andClose, andNew } from '@framework/Operations/EntityOperations';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FindOptionsAutocompleteConfig, ValueLine } from '@framework/Lines';
import { TypeaheadOptions } from '@framework/Components/Typeahead';
import { EntityLink, FilterOption, FindOptions, SearchControlLoaded } from '@framework/Search';
import CalendarModal from './Templates/MultiCalendar';
import { hoursToDuration } from './Templates/DurationLine';
import { Color } from '@framework/Basics/Color';
import { HtmlViewer } from './Templates/TaskHtmlEditor';
import * as Widgets from '@framework/Frames/Widgets';
import NotificationConfigWidget from './Templates/NotificationConfigWidget';
import { findIconDefinition } from '@fortawesome/fontawesome-svg-core';
import { getProject } from '../ProMT/ProMTClient';
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries';
import { ChangeEncryptionPassModal } from '../ProMT/Cryptography';
import { findProjectOrderPosition, findOrderPositionForLites } from '../Billing/BillingClient';
import { OrderPositionEntity, OrderPositionState, OrderPositionType } from '../Billing/Agile360.Billing';
import { currentUser } from '@extensions/Signum.Authorization/AuthClient';
import ValueLineModal from '@framework/ValueLineModal';
import { AccessTokenEntity, AccessTokenType } from '../Global/Agile360.Global';


export const defaultGray = "rgb(248, 249, 250)";

export function start(options: { routes: RouteObject[] }) {

  options.routes.push({ path: "/board/:boardId/:boardName?", element: <ImportComponent onImport={() => import("./Board/BoardPage")} /> });
  options.routes.push({ path: "/calendar/:userId?/:date?", element: <ImportComponent onImport={() => import("./Calendar/CalendarPage")} /> });
  Navigator.addSettings(new EntitySettings(BoardEntity, b => import('./Templates/Board')));
  Navigator.addSettings(new EntitySettings(ProjectEntity, p => import('./Templates/Project'), { modalSize: "xl" }));
  Navigator.addSettings(new EntitySettings(WorkLogEntity, w => import('./Templates/WorkLog'), {
    modalSize: "md",
    onCreateNew: oldPack => Constructor.constructPack(WorkLogEntity, { date: oldPack.entity.date, user: oldPack.entity.user }),
  }));
  Navigator.addSettings(new EntitySettings(WorkLocationLogEntity, t => import('./Templates/WorkLocationLog'), { isCreable: 'Never' }));
  Navigator.addSettings(new EntitySettings(TaskEntity, t => import('./Templates/Task'), {
    modalSize: "xl",
    autocomplete: fo => getTaskAutocompleteConfig(fo, undefined)
  }));
  Navigator.addSettings(new EntitySettings(CommentEntity, t => import('./Templates/Comment')));
  Navigator.addSettings(new EntitySettings(NewProjectModel, t => import('./Templates/NewProjectModel')));
  Navigator.addSettings(new EntitySettings(NewOrderEmbedded, t => import('./Templates/NewOrder')));
  Navigator.addSettings(new EntitySettings(AttachmentEntity, undefined, { isReadOnly: true }));
  Navigator.addSettings(new EntitySettings(ColumnEntity, t => import('./Templates/Column')));
  Navigator.addSettings(new EntitySettings(WorkLogReminderEntity, t => import('./Templates/WorkLogReminder')));
  Navigator.addSettings(new EntitySettings(WorkLogReminderChangeEntity, t => import('./Templates/WorkLogReminderChange')));
  Constructor.registerConstructor(WorkLogReminderChangeEntity, props => Finder.fetchEntities({
    queryName: WorkLogReminderEntity,
    filterOptions: [
      { token: WorkLogReminderEntity.token(e => e.user), value: toLite(AuthClient.currentUser()) },
    ],
  }).then(r => WorkLogReminderChangeEntity.New({
      configuration: toLite(r.first()),
      previousStartDate: r.first().startDate,
    })
  ));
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
  Navigator.addSettings(new EntitySettings(PushConfluenceEmbedded, t => import('./Templates/PushConfluence')));
  Navigator.addSettings(new EntitySettings(ProjectSplitModel, p => import('./Templates/ProjectSplit')));
  Navigator.addSettings(new EntitySettings(SynchronizationEntity, t => import('./Templates/Synchronization')));
  Navigator.addSettings(new EntitySettings(DynamicTaskScriptEntity, t => import('./Templates/DynamicTaskScript')));
  Constructor.registerConstructor(DynamicTaskScriptEntity, props => DynamicTaskScriptEntity.New({
    name: [getToString(props?.project), "Task Script"].notNull().join(" "),
    order: 0,
    ...props,
    eval: DynamicTaskScriptEval.New(),
  }));

  Navigator.getSettings(UserQueryEntity)!.overrideView((rep) => {
    rep.insertAfterLine(u => u.includeDefaultFilters, ctx => [
      <ValueLine ctx={ctx.subCtx(UserQueryMixin).subCtx(uqm => uqm.specialUserQuery)}
        readOnly={ctx.readOnly || !AuthClient.isPermissionAuthorized(SpecialUserQueryPermission.ChangeSpecialUserQuery)} />,
    ]);
  });

  QuickLinks.registerQuickLink(BoardEntity, ctx => new QuickLinks.QuickLinkLink("Viewboard", () => "View Board", getBoardUrl(ctx.lite), { icon: "border-all", group: null, iconColor: "violet", color: "info" }));
  QuickLinks.registerQuickLink(TaskEntity, ctx => {
    return Finder.inDB(ctx.lite, TaskEntity.token(a => a.entity.project.entity!.syncIntegration))
      .then(si => {
        if (si != null && si.synchronizationType == "TFS") {
          return new QuickLinks.QuickLinkLink("AzureDevOpsWorkItem", () => "Azure DevOps WorkItem",
            si.url + "/" + si.projectName + "/_workitems/edit/" + getToString(ctx.lite)?.between("-", " - "),
            { icon: "square-up-right", group: null, iconColor: "rgba(0, 120, 212, 1)", color: "primary", openInAnotherTab: true });
        }
        return undefined;
      })
  });

  var green = "#27AE60"
  var yellow = "#F39C12";
  var red = "#CB4335";
  var violet = "#7D3C98";

  AlertToast.icons[ProjectAlert.AddedAsMemberOfProject.key!] = <FontAwesomeIcon icon="users" color={green} />
  AlertToast.icons[ProjectAlert.RemovedAsMemberOfProject.key!] = <FontAwesomeIcon icon="users-slash" color={red} />
  AlertToast.icons[ProjectAlert.NewProjectMember.key!] = <FontAwesomeIcon icon="users" color={green} />
  AlertToast.icons[ProjectAlert.ProjectMemberRemoved.key!] = <FontAwesomeIcon icon="users-slash" color={red} />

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

  AlertToast.icons[WorkLogAlert.WorkLogCreatedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={green} />
  AlertToast.icons[WorkLogAlert.WorkLogModifiedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={yellow} />
  AlertToast.icons[WorkLogAlert.WorkLogDeletedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={red} />

  registerToString(TaskEntity, t => t.isNew ? t.title : t.toStr ?? "");

  Widgets.onWidgets.push(ctx => {

    var entity = ctx.ctx.value;

    if (!entity.isNew)
      if (ProjectEntity.isInstance(entity) ||
        TaskEntity.isInstance(entity) ||
        ColumnEntity.isInstance(entity))
        return <NotificationConfigWidget lite={toLite(entity)} />;

    return undefined;
  });

  Finder.formatRules.push({
    name: "HoursDuration",
    isApplicable: qt => qt.filterType == "Decimal" && qt.unit != null && qt.fullKey.endsWith("Duration") && qt.propertyRoute != null && isDuration(qt.propertyRoute) ||
      qt.fullKey.endsWith("BillableTime")
    ,
    formatter: qt => {
      return new Finder.CellFormatter((cell: number | undefined) => cell == undefined ? "" : <span className="try-no-wrap">{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
    }
  });

  Finder.formatRules.push({
    name: "HoursDuration",
    isApplicable: qt => qt.fullKey.endsWith("BillableTime"),
    formatter: qt => {
      return new Finder.CellFormatter((cell: number | undefined) => cell == undefined || cell == 0 ? "" : <span className="text-warning try-no-wrap">{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
    }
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

  function isDuration(propertyRoute: string): boolean {
    const pr = PropertyRoute.tryParseFull(propertyRoute);
    if (pr == null)
      return false;
    const rt = pr.findRootType();
    return rt.name == WorkLogEntity.typeName && pr.member?.name == "Duration";
  }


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

  Constructor.registerConstructor(WorkLogEntity, async props => {
    var comment = !props?.task ? null :
      await Finder.inDB(props.task, TaskEntity.token(t => t.project.entity?.workLogCommentMandatory)) ? null : getToString(props.task);

    return WorkLogEntity.New({
      date: DateTime.local().startOf("day").toISODate(),
      user: toLite(AuthClient.currentUser()),
      comment: comment!,
      ...props
    });
  });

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

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.Archive, {
    hideOnCanExecute: true,
    confirmMessage: eoc => ProjectMessage.AreYouSureYouWantToArchiveTheProject0.niceToString(getToString(eoc.entity)),
    color: "warning"
  }));

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.Delete, {
    hideOnCanExecute: true,
  }));

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.ChangeEncryptionPassword, {
    isVisible:eoc => false,
    onClick: eoc => {
      return ChangeEncryptionPassModal.show(eoc.getLite()).then(entityPack => {
        MessageModal.show({
          message: entityPack ? ProjectMessage.PasswordSuccessfullyChanged.niceToString() : ProjectMessage.AnErrorInChangePasswordProcessOccuredPleaseTryAgain.niceToString(),
          style: entityPack ? 'success' : 'error',
          title: ProjectMessage.ChangeEncryptionPassword.niceToString(),
          buttons: 'ok'
        }).then(a => entityPack);
      });
    }
  }));

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.CreateISODocuments, {
    isVisible: eoc => false,
  }));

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

  Operations.addSettings(new EntityOperationSettings(TaskOperation.Save, {
    onClick: eoc =>
      Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, BillableChangeBehaviour.value("Ask"))
        .then(eoc.onExecuteSuccess ?? (pack => {
          eoc.frame.onReload(pack);
          Operations.notifySuccess();
        }))
        .catch(ifError(ValidationError, e => eoc.frame.setError(e.modelState, "entity")))
        .catch(e => {
          if (e instanceof ServiceError && e.httpError.exceptionMessage && e.httpError.exceptionMessage.startsWith("BillableChangeBehaviour: ")) {
            return SelectorModal.chooseEnum(BillableChangeBehaviour, BillableChangeBehaviour.values().filter(a => a != "Ask"), {
              message: <div className="my-2">
                {e.httpError.exceptionMessage.after("BillableChangeBehaviour: ").split("\n").map((a, i) => <p key={i}>{a}</p>)}
              </div>
            })
              .then(bl => bl && eoc.defaultClick(bl))
          }
          throw e;
        })
    ,
    contextual: {
      onClick: coc => coc.defaultClick()
    },
    contextualFromMany: {
      onClick: coc => coc.defaultClick()
    }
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

  Operations.addSettings(new Operations.EntityOperationSettings(ProjectMemberOperation.CopyToAnotherProject, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromLite(coc.context.lites[0], coc.operationInfo.key, project).then(() => {
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    },
    contextualFromMany: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromMultiple(coc.context.lites, coc.operationInfo.key, {}, project).then(report => {
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    }
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(ExternalProjectMemberOperation.CopyToAnotherProject, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ExternalProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromLite(coc.context.lites[0], coc.operationInfo.key, project).then(() => {
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    },
    contextualFromMany: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ExternalProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromMultiple(coc.context.lites, coc.operationInfo.key, {}, project).then(report => {
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    }
  }));

  Finder.registerPropertyFormatter(ProjectEntity.tryPropertyRoute(a => a.description), new Finder.CellFormatter((cell, ctx) => {
    return cell && <HtmlViewer text={cell} />;
  }, true));

  Finder.registerPropertyFormatter(TaskEntity.tryPropertyRoute(a => a.description), new Finder.CellFormatter((cell, ctx) => {
    return cell && <HtmlViewer text={cell} />;
  }, true));

  Finder.registerPropertyFormatter(CommentEntity.tryPropertyRoute(a => a.text), new Finder.CellFormatter((cell, ctx) => {
    return cell && <HtmlViewer text={cell} />;
  }, true));

  Finder.registerPropertyFormatter(WorkLogEntity.tryPropertyRoute(wl => wl.comment),
    new Finder.CellFormatter((cell, ctx) => cell && <span style={{ whiteSpace: 'nowrap' }}>{cell}</span>, true));

  Finder.addSettings({
    queryName: ProjectEntity,
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
        filters: [
          { token: "Entity.Id", operation: "EqualTo" },
          { token: "Entity.ToString", operation: "Contains" },
          { token: ProjectEntity.token(a => a.entity.description), operation: "Contains" },
          { token: ProjectEntity.token(a => a.entity.projectPrefix), operation: "EqualTo" },
        ]
      },
      {
        pinned: { label: TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
        token: ProjectEntity.token(a => a.state),
        value: ProjectState.value("Active"),
      }
    ]
  })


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

  Operations.addSettings(new EntityOperationSettings(TaskOperation.MigrateToExistingProject, {
    group: migrateGroup,
    onClick: eoc => Finder.find<ProjectEntity>({
      queryName: ProjectEntity,
      filterOptions: [{ token: ProjectEntity.token(a => a.entity), operation: "DistinctTo", value: eoc.entity.project }]
    })
      .then(pro => pro && migrateTask(eoc, pro)),
  }));


  Operations.addSettings(new EntityOperationSettings(TaskOperation.MigrateToNewProject, {
    group: migrateGroup,
    onClick: eoc =>
      Finder.inDB(eoc.entity.project, ProjectEntity.token(a => a.entity.projectPrefix))
        .then(prefix => Navigator.view(ProjectEntity.New({ name: eoc.entity.title, projectPrefix: prefix ?? "", state: "Active" })))
        .then(pro => pro && migrateTask(eoc, toLite(pro)))
  }));

  function migrateTask(eoc: Operations.EntityOperationContext<TaskEntity>, targetProject: Lite<ProjectEntity>): Promise<void> {

    var model = ProjectSplitModel.New({
      sourceProject: eoc.entity.project,
      targetProject: targetProject,
      tasks: [newMListElement(TaskActionEmbedded.New({ task: toLite(eoc.entity) }))]
    });

    return splitProject(eoc.entity.project, model)
      .then(projectPack => Navigator.API.fetchEntityPack(toLite(eoc.entity)))
      .then(taskPack => eoc.frame.onReload(taskPack));
  }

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

  Operations.addSettings(new Operations.ConstructorOperationSettings(ProjectOperation.Create, {
    onConstruct: coc => {
      const viewAndExecute = (model: NewProjectModel): Promise<EntityPack<ProjectEntity> | undefined> => {
        return Navigator.view(model)
          .then(m => m && coc.defaultConstruct(m)
            .catch(e => ErrorModal.showErrorModal(e).then(() => viewAndExecute(m))));
      };

      return viewAndExecute(NewProjectModel.New({
        members: [newMListElement(toLite(AuthClient.currentUser()))],
        projectPrefix: "TFS",
        createNewBoard: NewBoardEmbedded.New({
          columns: [
            newMListElement(NewColumnEmbedded.New({ name: "To Do" })),
            newMListElement(NewColumnEmbedded.New({ name: "Done", archiveTasksOlderThan: 10, })),
          ]
        }),
        createNewOrderPositions: null
      }));
    }
  }));

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.Sync, {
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

  function splitProject(project: Lite<ProjectEntity>, model: ProjectSplitModel): Promise<EntityPack<ProjectEntity> | undefined> {
    return Navigator.view(model, { modalSize: "xl" })
      .then(split => {
        if (!split)
          return undefined;

        return Operations.API.executeLite(project, ProjectOperation.Split, split)
          .then(pack => {
            Operations.notifySuccess();
            return showNewProject(split).then(() => pack);
          })
          .catch(e => ErrorModal.showErrorModal(e).then(() => splitProject(project, split)));
      });
  }

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.Split, {
    onClick: eoc => splitProject(toLite(eoc.entity), ProjectSplitModel.New({ sourceProject: toLite(eoc.entity) }))
      .then(pack => eoc.frame.onReload(pack))
  }));


  function showNewProject(split: ProjectSplitModel): Promise<any> {
    return MessageModal.show({
      style: "success",
      title: TaskMessage.ProjectSplitSuccesfullyExecuted.niceToString(),
      message: <div>
        <p>{TaskMessage.AllTheSelectedEntitiesHaveBeenSucesfullyMigrated.niceToString()}</p>
        <p>{TaskMessage.DoYouWantToOpenTheTargetProject0.niceToString(getToString(split.targetProject))}</p>
      </div>,
      buttons: "yes_no",
    }).then(b => b != "yes" ? undefined : Navigator.view(split.targetProject));
  }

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

  function showCloneUsersResults(creationDate: string) {
    return Finder.explore({
      queryName: WorkLogEntity, filterOptions: [
        { token: WorkLogEntity.token(wl => wl.entity.creationDate), value: creationDate },
      ],
      includeDefaultFilters: false,
    });
  }

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.CloneAsFicticious, {
    icon:"copy",
    isVisible: () => false,
    contextual: { isVisible : () => true },
    contextualFromMany: { isVisible: () => true },
    commonOnClick: async oc => {
      oc.onConstructFromSuccess = (pack => {
        Operations.notifySuccess();
        return Navigator.createNavigateOrTab(pack, oc.event!);
      });

      var wl = await oc.getEntity();
      var orderPosition = wl.billable?.orderPosition;
      if (orderPosition == null) {
        var op = await Finder.find<OrderPositionEntity>({
          queryName: OrderPositionEntity,
          filterOptions: [
            {
              token: OrderPositionEntity.token(o => o.state), value: OrderPositionState.value("Active"),
            },
          ]
        });
        if (!op)
          return;
        orderPosition = op;
      }
      return oc.defaultClick(orderPosition).then(() => {
        if (oc instanceof Operations.ContextualOperationContext<WorkLogEntity>)
          (oc as Operations.ContextualOperationContext<WorkLogEntity>).context.markRows({})
      });
    }
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.AddToDelimitationDocument, {
    isVisible: () => false,
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.RemoveFromDelimitationDocument, {
    isVisible: () => false,
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.Delete, {
    contextualFromMany: { isVisible: coc => coc.context.container instanceof SearchControlLoaded ? !coc.context.container.props.findOptions.groupResults : true }
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.CloneForUsers, {
    isVisible: () => false,
    onClick: eoc => Navigator.API.fetch(eoc.entity.task!)
      .then(task => findUsers(task, eoc.entity.user))
      .then(c => {
        if (c) {
          var creationDate = DateTime.local().toISO();
          eoc.onExecuteSuccess = async pack => {
            showCloneUsersResults(creationDate);
          };
          eoc.defaultClick(c, creationDate);
        }
      }),
    contextual: {
      isVisible: () => true,
      onClick: coc => Navigator.API.fetch(coc.context.lites[0])
        .then(wh => Navigator.API.fetch(wh.task!)
          .then(task => findUsers(task, wh.user))
          .then(c => {
            if (c) {
              var creationDate = DateTime.local().toISO();
              coc.onContextualSuccess = report => {
                showCloneUsersResults(creationDate)
                  .then(() => coc.context.markRows(report.errors));
              };
              coc.defaultClick(c, creationDate);
            }
          })
        )
    }
  }));


  function showCloneDatesResults(creationDate: string) {
    return Finder.explore({
      queryName: WorkLogEntity, filterOptions: [
        { token: WorkLogEntity.token(wl => wl.entity.creationDate), value: creationDate },
      ],
      includeDefaultFilters: false,
    });
  }

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.CloneForDates, {
    isVisible: () => false,
    onClick: eoc => CalendarModal.show(eoc.entity.date)
      .then(dates => {
        if (dates) {
          var creationDate = DateTime.local().toISO();
          eoc.onExecuteSuccess = pack => {
            showCloneDatesResults(creationDate);
            return Promise.resolve();
          };
          return eoc.defaultClick(dates, creationDate);
        }
      }),
    contextual: {
      isVisible: () => true,
      onClick: coc => Navigator.API.fetch(coc.context.lites[0])
        .then(wh => CalendarModal.show(wh.date)
          .then(dates => {
            if (dates) {
              var creationDate = DateTime.local().toISO();
              coc.onContextualSuccess = report => {
                showCloneDatesResults(creationDate)
                  .then(() => coc.context.markRows(report.errors));
              };
              coc.defaultClick(dates, creationDate);
            }
          }))
    },
    contextualFromMany: {
      isVisible: () => true,
      onClick: coc => Navigator.API.fetch(coc.context.lites[0])
        .then(wh => CalendarModal.show(wh.date)
          .then(dates => {
            if (dates) {
              var creationDate = DateTime.local().toISO();
              coc.onContextualSuccess = report => {
                showCloneDatesResults(creationDate)
                  .then(() => coc.context.markRows(report.errors));
              };
              coc.defaultClick(dates, creationDate);
            }
          }))
    }
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.RecalculateBillable, {
    icon: "gears",
    isVisible: (ctx) => false,
    contextual: { isVisible: coc => true },
    contextualFromMany: { isVisible: coc => true },
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.SyncWorkPlans, {
    onClick: async coc => {
      var task = await Finder.find<TaskEntity>({
        queryName: TaskEntity,
        filterOptions: [{ token: TaskEntity.token(a => a.state), value: TaskState.value("Active") },
        { token: TaskEntity.token(a => a.entity.avoidConsecutiveWorkLimit), value: true }],
        includeDefaultFilters: false,

      }, {
        message: `Bitte wählen Sie einen Task aus aus`,
        searchControlProps: {
          showFilters: false,
          create: false,
          showFilterButton: false,
          showBarExtension: false,
          showFooter: false,
          showSelectedButton: false
        },
        autoSelectIfOne: true
      });

      if (task == undefined)
        return;

      var date = await ValueLineModal.show({ type: { name: "DateOnly" }, valueLineType: "DateTime", message: "Minimaldatum wählen", title: "Minimaldatum", initialValue: DateTime.local().toISODate() });

      if (date == undefined)
        return;

      var plan = SyncWorkPlanModel.New({
        task: task,
        creationDate: DateTime.local().toISO(),
        minDate: date,
      });

      await coc.defaultClick(plan);
    }
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.SetOrderPosition, {
    isVisible: () => false,
    contextual: { isVisible: () => true },
    icon: "right-left",

    commonOnClick: eoc => eoc.getEntity().then(e => SelectorModal.chooseEnum(WorkLogBillingType, WorkLogBillingType.values(), {
      size: 'sm',
      title: WorkLogBillingType.niceTypeName(),
      message: WorkLogBillingType.niceTypeName(),
      }
    ).then(async t => {
      if (t == undefined)
        return;
      if (t == 'NotBillable')
        return eoc.defaultClick(null);
      if (t == 'Billable') {
        var project = await Finder.inDB(e.task, TaskEntity.token(t => t.project));
        if (project == null)
          return;
        return findProjectOrderPosition(project).then(op => op && eoc.defaultClick(op));
      }
    })),

    contextualFromMany: {
      isVisible: () => true,
      onClick: coc => SelectorModal.chooseEnum(WorkLogBillingType, WorkLogBillingType.values(), {
        size: 'sm',
        title: WorkLogBillingType.niceTypeName(),
        message: WorkLogBillingType.niceTypeName(),
      }).then(t => {
        if (t == undefined)
          return;
        if (t == 'NotBillable')
          return coc.defaultClick(null);
        if (t == 'Billable')
          return findOrderPositionForLites(coc.context.lites as Lite<WorkLogEntity>[]).then(op => op && coc.defaultClick(op));
      }),
    }
  }));


  Operations.addSettings(new Operations.ContextualOperationSettings(TaskOperation.SetBillableLabelAndRecalculate, {
    icon: "tag",
    isVisible: coc => {
      return (coc.tryGetValueFromSearchControl(WorkLogEntity.token<Lite<ProjectEntity>>("Project")) ?? coc.tryGetValueFromSearchControl(WorkLogEntity.token(a => a.task.entity?.project))) != null &&
        coc.tryGetValueFromSearchControl(WorkLogEntity.token(a => a.task)) != null &&
        coc.tryGetValueFromSearchControl(WorkLogEntity.token(a => a.task.entity).expression<Lite<LabelEntity>>("[Billable]")) != null;
    },
    onClick: coc => {
      var project = coc.tryGetValueFromSearchControl(WorkLogEntity.token<Lite<ProjectEntity>>("Project"))?.value ?? coc.getValueFromSearchControl(WorkLogEntity.token(a => a.task.entity?.project))!;
      var task = coc.getValueFromSearchControl(WorkLogEntity.token(a => a.task))!;
      var currentBillable = coc.getValueFromSearchControl(WorkLogEntity.token(a => a.task.entity).expression<Lite<LabelEntity>>("[Billable]"));
      var synchronizationTypePromise = Finder.inDB(project, ProjectEntity.token(a => a.entity.syncIntegration!.synchronizationType));

      return Finder.getResultTable({
        queryName: LabelEntity,
        filterOptions: [
          { token: LabelEntity.token(l => l.entity.type!.kind), value: LabelKind.value("Billable") },
          { token: LabelEntity.token(l => l.entity.project), value: project },
        ],
        columnOptions: [{ token: LabelEntity.token(l => l.entity.color) }],
        columnOptionsMode: "ReplaceAll",
        pagination: { mode: "All" }
      })
        .then(table => {

          if (table.rows.length == 0)
            throw new Error(TaskMessage.Project0HasNoLabelsWithTypeBillable.niceToString(getToString(project)))

          var clear = newLite(LabelEntity, -1, " - none - ");

          var lites = table.rows.map(a => a.entity!);
          lites.push(clear);

          return synchronizationTypePromise.then(st =>
            SelectorModal.chooseLite(LabelEntity, lites, {
              title: TaskMessage.SelectNewBillableLabel.niceToString(),
              buttonDisplay: lite => {

                var color = table.rows.singleOrNull(a => is(a.entity, lite))?.columns[0] || defaultGray;
                var selected = is(currentBillable ?? clear, lite);

                var span = <span style={{ wordBreak: "break-all", whiteSpace: "nowrap", padding: "0px 10px", color: Color.parse(color).opositePole().toString(), borderColor: color, backgroundColor: color }} title={getToString(lite)}>
                  {getToString(lite)}
                </span>;

                if (selected)
                  return <span>{" » "} {span} {" « "}</span>;
                return span;
              },
              message: <p>
                {TaskMessage.PleaseSelectALabelForTask0.niceToString().formatHtml(<EntityLink lite={task} />)}
                <ul>
                  <li>{TaskMessage.ChangeTheLabelInTheLocalTask.niceToString()}</li>
                  {st == "TFS" && <li>{TaskMessage.ChangeTheLabelInAzureDevOpsWotkItem.niceToString()}</li>}
                  <li>{TaskMessage.RecalculateBillableForAllSelectedWorkLogs.niceToString()}</li>
                </ul>
              </p>
            })
          ).then(res => {
            if (res == null)
              return;

            return Operations.API.constructFromMany(coc.context.lites, coc.operationInfo.key, res == clear ? null : res)
              .then((pack => {
                Operations.notifySuccess();
                if (pack == null)
                  coc.context.markRows({});
              }));
          });
        });
    }
  }));

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.Save, {
    alternatives: eoc => [
      andClose(eoc),
      andClone(eoc),
      andNew(eoc, false),
    ]
  }));

  function andClone(eoc: EntityOperationContext<WorkLogEntity>): AlternativeOperationSetting<WorkLogEntity> {

    return ({
      name: "andClone",
      text: WorkLogMessage._0AndClone.niceToString(eoc.textOrNiceName()),
      icon: ["far", "clone"],
      keyboardShortcut: eoc.keyboardShortcut && { altKey: true, ctrlKey: true, ...eoc.keyboardShortcut },
      isVisible: eoc.frame!.allowExchangeEntity && Navigator.isCreable(eoc.entity.Type, { customComponent: true, isSearch: true }),
      onClick: () => {
        eoc.onExecuteSuccess = pack => {
          Operations.notifySuccess();

          const e = pack.entity;

          return Navigator.toEntityPack(WorkLogEntity.New({
            user: e.user,
            date: e.date,
            task: e.task,
            comment: e.comment
          }))
            .then(newPack => newPack && eoc.frame.onReload(newPack, false));
        };
        return eoc.defaultClick();
      }
    });
  }

  var orderPositionFilters: FilterOption[] = OrderPositionEntity.tryTypeInfo() == null ? [] : [
    {
      token: WorkLogEntity.token(bl => bl.entity.billable!.orderPosition.entity!.order),
      pinned: { column: 0, active: "WhenHasValue" }
    },
    {
      token: WorkLogEntity.token(bl => bl.entity.billable!.orderPosition),
      pinned: { column: 1, active: "WhenHasValue" }
    }];

  Finder.addSettings({
    queryName: WorkLogEntity,
    showContextMenu: fp => true,
    defaultFilters: [
      {
        token: WorkLogEntity.token(wl => wl.user),
        pinned: { column: 0, active: "WhenHasValue" }
      },
      {
        token: WorkLogEntity.token(wl => wl.entity.task!.entity!.project),
        pinned: { column: 1, active: "WhenHasValue" }
      },
      {
        token: WorkLogEntity.token(wl => wl.task),
        pinned: { column: 2, active: "WhenHasValue" }
      },
      {
        token: WorkLogEntity.token(bl => bl.date),
        operation: "GreaterThanOrEqual",
        pinned: { label: "From", column: 0, row: 1, active: "WhenHasValue" }
      },
      {
        token: WorkLogEntity.token(bl => bl.date),
        operation: "LessThanOrEqual",
        pinned: { label: "To", column: 1, row: 1, active: "WhenHasValue" }
      },
      ...orderPositionFilters      
    ],
    defaultAggregates: [{
      token: WorkLogEntity.token(a => a.duration).sum(),
      summaryToken: WorkLogEntity.token(a => a.duration).sum()
    }],
    hiddenColumns: [ // Too Slow for now
      { token: "Entity.Warning" },
      WorkLogEntity.tryMemberInfo(a=>a.isFicticious) ? { token: "Entity.IsFicticious" } : null
    ].notNull(),
    rowAttributes: (row, columns) => {
      var index = columns.indexOf("Entity.Warning");
      var warning = row.columns[index] as DayLogWarning | undefined;      
      var isFicticious = row.columns[columns.indexOf("Entity.IsFicticious")] as boolean | undefined;

      function warningClasses() {
        return warning == undefined ? undefined : warning == "Overlaping" ? "text-danger fw-bold" :
          warning == "ExceedsConsecutiveTimeLimit" ? "text-warning fw-bold" :
            warning == "ExceedsCustomerLimitPerDay" ? "text-info fw-bold" :
              "fw-bold";
      }

      return {
        className: classes(warningClasses(), isFicticious ? "opacity-50" : ""),
        title: warning == undefined ? undefined : DayLogWarning.niceToString(warning),
      };
    }
  });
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

export function getOtherProject(sourceProject?: Lite<ProjectEntity> | undefined, onlyUnEncrypted?: boolean) {
  if (!sourceProject)
    return Promise.resolve();

  return Finder.find<ProjectEntity>({
    queryName: ProjectEntity,
    filterOptions: [
      { token: ProjectEntity.token(a => a.entity), operation: 'DistinctTo', value: sourceProject, frozen: true },
      !onlyUnEncrypted ? undefined : { token: ProjectEntity.token(a => a.entity.encryptMeetingProtocols), operation: 'DistinctTo', value: true, frozen: true }
    ]
  });
}

export function getUserAbbreviation(firstName: string, lastName: string) {

  var firstName = firstName.trim().toUpperCase().substring(0, 1);
  var lastName = lastName.trim().toUpperCase().substring(0, 2);

  return firstName + lastName;
}

export module API {

  export function board(boardId: string, onlyBillable: boolean | undefined): Promise<BoardInfo> {
    return ajaxGet<BoardInfo>({ url: "/api/board/" + boardId + "?" + QueryString.stringify({ onlyBillable }) }).then(bi => {

      bi.columns.forEach((c, k) => {
        c.tasks.forEach((t, j) => {
          t.hashCode = t.taskTicks ^
            ((t.assignedToTicks ?? 0) << 1) ^
            (t.comments << 4) ^
            ((t.workHours * 100) << 4) ^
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

  export function workLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: number }> {
    return ajaxPost({ url: "/api/workLogs" }, calendarModel);
  }

  export function workLocationLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: WorkLocationLogEntity }> {
    return ajaxPost({ url: "/api/workLocationLogs" }, calendarModel);
  }

  export function billableWorkLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: number }> {
    return ajaxPost({ url: "/api/billableWorkLogs" }, calendarModel);
  }

  export function productiveWorkLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: number }> {
    return ajaxPost({ url: "/api/productiveWorkLogs" }, calendarModel);
  }

  export function workDay(request: WorkDayRequestModel): Promise<Array<WorkLogProject>> {
    return ajaxPost({ url: "/api/workDay" }, request);
  }

  export function getProjects(request: Array<Lite<WorkLogEntity>>): Promise<Array<Lite<ProjectEntity>>> {
    return ajaxPost({ url: "/api/workLogs/projects" }, request);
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

  export function notificatioConfig(target: Lite<TaskEntity | ProjectEntity | ColumnEntity>): Promise<NotificationResult> {
    return ajaxPost({ url: `/api/notificatioConfig` }, target);
  }

  export function boardNotificatioConfig(board: Lite<BoardEntity>): Promise<BoardNotificationResult> {
    return ajaxPost({ url: `/api/boardNotificatioConfig` }, board);
  }

  export function changeNotificatioConfig(target: Lite<TaskEntity | ProjectEntity | ColumnEntity>): Promise<void> {
    return ajaxPost({ url: `/api/changeNotificatioConfig` }, target);
  }

  export function translateComment(text: string): Promise<string | null> {
    return ajaxPost({ url: `/api/workLogs/translateComment` }, text);
  }
}


export interface BoardNotificationResult {
  project: NotificationResult;
  columns: { [columnId: number]: NotificationResult };
}

export interface NotificationResult {
  overriden: boolean;
  receiveNotifications: boolean;
}

export interface SyncState {
  lastAction: string | null;
  taskCount: number;
  taskPos: number;
}

export interface WorkLogProject {
  workLog: WorkLogEntity;
  project?: Lite<ProjectEntity>;
  orderPositionType?: OrderPositionType;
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
  workHours: number;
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


