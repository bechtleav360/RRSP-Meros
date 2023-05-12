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
import { green, red, violet, yellow } from '../Meros.Project/ProjectClient'


export const defaultGray = "rgb(248, 249, 250)";

export function start(options: { routes: RouteObject[] }) {

  options.routes.push({ path: "/calendar/:userId?/:date?", element: <ImportComponent onImport={() => import("./Calendar/CalendarPage")} /> });

  Navigator.addSettings(new EntitySettings(WorkLogEntity, w => import('./Templates/WorkLog'), {
    modalSize: "md",
    onCreateNew: oldPack => Constructor.constructPack(WorkLogEntity, { date: oldPack.entity.date, user: oldPack.entity.user }),
  }));
  Navigator.addSettings(new EntitySettings(WorkLocationLogEntity, t => import('./Templates/WorkLocationLog'), { isCreable: 'Never' }));

  Navigator.addSettings(new EntitySettings(WorkLogReminderEntity, t => import('./Templates/WorkLogReminder')));
  Navigator.addSettings(new EntitySettings(WorkLogReminderChangeEntity, t => import('./Templates/WorkLogReminderChange')));

  AlertToast.icons[WorkLogAlert.WorkLogCreatedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={green} />
  AlertToast.icons[WorkLogAlert.WorkLogModifiedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={yellow} />
  AlertToast.icons[WorkLogAlert.WorkLogDeletedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={red} />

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

  function isDuration(propertyRoute: string): boolean {
    const pr = PropertyRoute.tryParseFull(propertyRoute);
    if (pr == null)
      return false;
    const rt = pr.findRootType();
    return rt.name == WorkLogEntity.typeName && pr.member?.name == "Duration";
  }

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

  Finder.registerPropertyFormatter(WorkLogEntity.tryPropertyRoute(wl => wl.comment),
    new Finder.CellFormatter((cell, ctx) => cell && <span style={{ whiteSpace: 'nowrap' }}>{cell}</span>, true));

  function showCloneUsersResults(creationDate: string) {
    return Finder.explore({
      queryName: WorkLogEntity, filterOptions: [
        { token: WorkLogEntity.token(wl => wl.entity.creationDate), value: creationDate },
      ],
      includeDefaultFilters: false,
    });
  }

  Operations.addSettings(new EntityOperationSettings(WorkLogOperation.CloneAsFicticious, {
    icon: "copy",
    isVisible: () => false,
    contextual: { isVisible: () => true },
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
      WorkLogEntity.tryMemberInfo(a => a.isFicticious) ? { token: "Entity.IsFicticious" } : null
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



  TaskInfo

  WorkingClient.taskCardElements.insertAt(3,
    ti =>
      ti.workHours > 0 &&
      <li title={WorkLogEntity.nicePluralName()} >
        <FontAwesomeIcon icon="hourglass" /> <span>&nbsp;{toNumberFormat("0.##").format(ti.workHours)}</span>
      </li >);

}

declare module '../Signum.Entities' {

  interface TaskInfo {
    workHours: number;
  }
}

export module API {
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


}


export interface WorkLogProject {
  workLog: WorkLogEntity;
  project?: Lite<ProjectEntity>;
  orderPositionType?: OrderPositionType;
}

