import * as React from 'react';
import { RouteObject } from 'react-router';
import { DateTime } from 'luxon';
import { Tab } from 'react-bootstrap';
import { ajaxPost, ValidationError, ServiceError, ajaxGetRaw, saveFile, ajaxPostRaw } from '@framework/Services';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { Constructor } from '@framework/Constructor';
import { Operations, AlternativeOperationSetting, EntityOperationContext, EntityOperationSettings, ContextualOperationContext, ContextualOperationSettings } from '@framework/Operations';
import { ImportComponent } from '@framework/ImportComponent';
import { Lite, toLite, getToString, is, SearchMessage, JavascriptMessage } from '@framework/Signum.Entities';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import SelectorModal from '@framework/SelectorModal';
import { getQueryKey, newLite, PropertyRoute, toNumberFormat } from '@framework/Reflection';
import { classes, ifError, softCast } from '@framework/Globals';
import { EntityOperations } from '@framework/Operations/EntityOperations';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { EntityLink, FilterGroupOption, FilterOption, FindOptions, SearchControl, SearchControlLoaded, SearchValueLine } from '@framework/Search';
import { ProjectClient } from '../Meros.Project/ProjectClient';
import { BillableChangeBehaviour, BillableDayRequestModel, BillingQuery, CalendarModelEntiy, DayLogWarning, HROverviewModel, SyncWorkPlanModel, TypicalDayEmbedded, UserDayStateEntity, WorkDayRequestModel, WorkLocation, WorkLocationLogEntity, WorkLogAlert, WorkLogAssessmentModel, WorkLogEntity, WorkLogMessage, WorkLogOperation, WorkLogReminderChangeEntity, WorkLogReminderEntity, WorkLogState } from './Meros.WorkLogs';
import { FilterConditionOption, QueryToken, withoutAggregate, withoutPinned } from '@framework/FindOptions';
import { LabelEntity, LabelKind, LabelLiteModel, ProjectTaskMixin, TaskEntity, TaskMessage, TaskOperation, TaskState } from '../Meros.Tasks/Meros.Tasks';
import { hoursToDuration } from './Templates/DurationLine';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { ProjectEntity, ProjectMemberEntity, ProjectMessage } from '../Meros.Project/Meros.Project';
import CalendarModal from './MultiCalendar';
import AutoLineModal from '@framework/AutoLineModal';
import { Color } from '@framework/Basics/Color';
import { TasksClient } from '../Meros.Tasks/TasksClient';
import { BillableBehaviour, BillingRuleEntity, BillingRuleMessage, BillingScriptEntity } from './Scripts/Meros.WorkLogs.Scripts';
import { OrderProjectEntity, OrderPositionEntity, OrderPositionState, OrderPositionType } from '../Meros.Project/Orders/Meros.Project.Orders';
import { OrdersClient } from '../Meros.Project/Orders/OrdersClient';
import { BillingDocumentEntity } from './Documents/Meros.WorkLogs.Documents';
import { DocumentsClient } from './Documents/DocumentsClient';
import { ScriptsClient } from './Scripts/ScriptsClient';
import { CustomerEntity } from '../Meros.Project/Customers/Meros.Project.Customers';
import * as OrderPosition from '../Meros.Project/Orders/Templates/OrderPosition';
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';
import { FilterFieldMessage } from '../../Framework/Signum/React/Signum.DynamicQuery.Tokens';
import { StyleContext } from '@framework/TypeContext';
import { useAPI } from '../../Framework/Signum/React/Hooks';
import { FormGroup } from '../../Framework/Signum/React/Lines';

export namespace WorkLogsClient {

  export const defaultGray = "rgb(248, 249, 250)";

  export function start(options: { routes: RouteObject[]; }): void {

    ChangeLogClient.registerChangeLogModule("Meros.WorkLogs", () => import("./Changelog"));

    options.routes.push({ path: "/billableDay/:userId?/:date?", element: <ImportComponent onImport={() => import("./BillableDay/BillableDayPage")} /> });
    options.routes.push({ path: "/calendar/:userId?/:date?", element: <ImportComponent onImport={() => import("./Calendar/CalendarPage")} /> });
    options.routes.push({ path: "/hrOverview", element: <ImportComponent onImport={() => import("./Templates/HROverviewPage")} /> });

    Navigator.addSettings(new EntitySettings(WorkLogEntity, w => import('./Templates/WorkLog'), {
      modalSize: "md",
      onCreateNew: oldPack => Constructor.constructPack(WorkLogEntity, { date: oldPack.entity.date, user: oldPack.entity.user }),
    }));
    Navigator.addSettings(new EntitySettings(WorkLocationLogEntity, t => import('./Templates/WorkLocationLog'), { isCreable: 'Never' }));

    Navigator.addSettings(new EntitySettings(WorkLogReminderEntity, t => import('./Templates/WorkLogReminder')));
    Navigator.addSettings(new EntitySettings(WorkLogReminderChangeEntity, t => import('./Templates/WorkLogReminderChange')));

    Navigator.addSettings(new EntitySettings(TypicalDayEmbedded, a => import('./TypicalDay')));

    Navigator.getSettings(OrderProjectEntity)!.overrideView((rep) => {
      if (rep.ctx.value.state != "Draft")
        rep.addTab("appTabs", <Tab eventKey="docs" title={BillingDocumentEntity.niceName()}>
          <h3>{BillingDocumentEntity.nicePluralName()}</h3>
          <SearchControl deps={[rep.ctx.frame!.refreshCount]} findOptions={{
            queryName: BillingDocumentEntity,
            filterOptions: [{ token: BillingDocumentEntity.token(a => a.order), value: rep.ctx.value }]
          }} />
        </Tab>);

      rep.addTab("appTabs", <Tab eventKey="logs" title={WorkLogEntity.niceName()}>
        <h3>{WorkLogEntity.nicePluralName()}</h3>
        <SearchControl deps={[rep.ctx.frame!.refreshCount]} findOptions={{
          queryName: WorkLogEntity,
          includeDefaultFilters: false,
          filterOptions: [{ token: WorkLogEntity.token(a => a.entity.billable!.order), value: rep.ctx.value }]
        }} />
      </Tab>);
    });

    OrderPosition.Options.internalBilledOnClick = ctx => Finder.explore(
      {
        queryName: WorkLogEntity,
        includeDefaultFilters: false,
        filterOptions: [
          { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), operation: 'EqualTo', value: ctx.value, frozen: true },
          { token: WorkLogEntity.token(a => a.entity.billable?.document), operation: 'DistinctTo', value: null, frozen: true },
        ],
        columnOptionsMode: 'ReplaceOrAdd',
        columnOptions: [
          {
            token: WorkLogEntity.token(a => a.duration),
            summaryToken: WorkLogEntity.token(a => a.duration).sum()
          },
        ]
      });

    OrderPosition.Options.internalConsumedOnClick = ctx => Finder.explore({
      queryName: WorkLogEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), operation: 'EqualTo', value: ctx.value, frozen: true }
      ],
      columnOptionsMode: 'ReplaceOrAdd',
      columnOptions: [
        {
          token: WorkLogEntity.token(a => a.duration),
          summaryToken: WorkLogEntity.token(a => a.duration).sum()
        },
      ]
    });

    Navigator.getSettings(OrderPositionEntity)!.overrideView((rep) => {
      var ctx = rep.ctx;
      rep.replaceElement(a => a.props.id == "WorkLogReplacer", d => {
        return [<div className="mt-4">
          <h3>{WorkLogEntity.nicePluralName()}</h3>
          <SearchControl
            onSearch={(fo, dataChanged) => dataChanged && ctx.frame?.frameComponent.forceUpdate()}
            onNavigated={() => ctx.frame?.frameComponent.forceUpdate()}
            deps={[ctx.value.ticks, ctx.frame?.refreshCount]}
            findOptions={{
              queryName: WorkLogEntity,
              includeDefaultFilters: false,
              filterOptions: [{ token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), value: ctx.value }]
            }} />
        </div>];
      });
    });

    OrderPosition.Options.getWorkLogSearchControl = p => <SearchValueLine
      label={WorkLogEntity.nicePluralName()}
      ctx={p.ctx}
      onExplored={() => p.ctx.frame?.frameComponent.forceUpdate()}
      deps={[p.ctx.frame?.refreshCount]}
      findOptions={{
        queryName: WorkLogEntity,
        includeDefaultFilters: false,
        filterOptions: [
          p.ctx.value.Type == "OrderProject" ? { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition.entity!.order), value: p.ctx.value } :
            { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), value: p.ctx.value },
          p.billed ? { token: WorkLogEntity.token(a => a.entity.billable?.document), operation: 'DistinctTo', value: null } : undefined
        ]
      }}
      valueToken={p.isTime ? WorkLogEntity.token(a => a.duration).sum() : WorkLogEntity.token(a => a.entity).expression("Cost").sum()}
      customStyle={{ fontWeight: "bold" }} />;

    OrderPosition.Options.showBillablieItemOnClick = p => Finder.explore({
      queryName: WorkLogEntity,
      includeDefaultFilters: false,
      filterOptions: [
        p.ctx.value.Type == "OrderProject" ? { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition.entity!.order), value: p.ctx.value } : { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), value: p.ctx.value },
        p.billed ? { token: WorkLogEntity.token(a => a.entity.billable?.document), operation: 'DistinctTo', value: null } : undefined
      ],
      columnOptionsMode: "ReplaceOrAdd",
      columnOptions: [{
        token: p.isTime ? WorkLogEntity.token(a => a.duration) : WorkLogEntity.token(a => a.entity).expression("Cost"),
        summaryToken: p.isTime ? WorkLogEntity.token(a => a.duration).sum() : WorkLogEntity.token(a => a.entity).expression("Cost").sum()
      }]
    }).then(() => p.onRefresh?.());

    Navigator.getSettings(TaskEntity)!.overrideView((rep) => {
      if (!rep.ctx.value.isNew) {
        if (BillingRuleEntity.tryTypeInfo()) {
          rep.insertAfterLine(u => u.dueDate, ctx => [
            <>
              <hr />
              <div className="lead">{ProjectMessage.Billing.niceToString()}</div>
              <CurrentBillableRulePickUser ctx={ctx} task={ctx.value} refreshCount={ctx.frame?.refreshCount} setRefreshCount={() => ctx.parent.frame?.entityComponent?.forceUpdate()} />
            </>
          ]);
        }
        rep.insertAfterLine(u => u.dueDate, ctx => [<SearchValueLine ctx={ctx} create
          findOptions={{ queryName: WorkLogEntity, includeDefaultFilters: false, filterOptions: [{ token: WorkLogEntity.token(a => a.task), value: ctx.value }] }}
          valueToken={WorkLogEntity.token(a => a.duration).sum()}
          label={() => WorkLogEntity.nicePluralName()} />
        ]);
      }
    });

    AlertToast.icons[WorkLogAlert.WorkLogCreatedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={ProjectClient.green} />;
    AlertToast.icons[WorkLogAlert.WorkLogModifiedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={ProjectClient.yellow} />;
    AlertToast.icons[WorkLogAlert.WorkLogDeletedForYour.key!] = <FontAwesomeIcon icon="hourglass" color={ProjectClient.red} />;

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


    Finder.formatRules.push({
      name: "Billable Time Aggregate",
      isApplicable: (qt, scl) => {
        if (qt == null)
          return false;

        if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(WorkLogEntity))
          return false;

        return startsWithToken(qt, "Entity.BillableTime");
      },
      formatter: (qt, sc) => {

        const numberFormat = toNumberFormat(qt.format);

        var index = sc?.state.resultTable?.columns.indexOf("Entity.BillableTime.Sum");
        if (index == -1)
          index = sc?.state.resultTable?.columns.indexOf("BillableTime.Sum");

        return new Finder.CellFormatter((cell: number, ctx) => {

          var worked = index != null && index != -1 ? ctx.row.columns[index] : undefined;

          return cell == undefined ? "" :
            cell == 0 ? <span className="try-no-wrap text-muted">{numberFormat.format(cell) + "\u00a0" + qt.unit}</span> :

              <span className={classes("try-no-wrap")} style={{ color: worked != undefined && worked != cell ? billableLeftColor : undefined }}>
                {numberFormat.format(cell) + "\u00a0" + qt.unit}
              </span>;

        }, false, "numeric-cell");
      }
    });

    Finder.formatRules.push({
      name: "IBOF Time Aggregate",
      isApplicable: (qt, scl) => {
        if (qt == null)
          return false;

        if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(WorkLogEntity))
          return false;

        return startsWithToken(qt, "Entity.IBOFTime");
      },
      formatter: (qt, sc) => {

        const numberFormat = toNumberFormat(qt.format);

        var index = sc?.state.resultTable?.columns.indexOf("Entity.IBOFTime.Sum");
        if (index == -1)
          index = sc?.state.resultTable?.columns.indexOf("IBOFTime.Sum");

        return new Finder.CellFormatter((cell: number, ctx) => {

          var worked = index != null && index != -1 ? ctx.row.columns[index] : undefined;

          return cell == undefined ? "" :
            cell == 0 ? <span className="try-no-wrap text-muted">{numberFormat.format(cell) + "\u00a0" + qt.unit}</span> :

              <span className={classes("try-no-wrap")} style={{ color: worked != undefined && worked != cell ? IBOFLeftColor : undefined }}>
                {numberFormat.format(cell) + "\u00a0" + qt.unit}
              </span>;

        }, false, "numeric-cell");
      }
    });

    Finder.formatRules.push({
      name: "MicroMacro Time Aggregate",
      isApplicable: (qt, scl) => {
        if (qt == null)
          return false;

        if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(WorkLogEntity))
          return false;

        return startsWithToken(qt, "Entity.MicroMacroTime");
      },
      formatter: (qt, sc) => {

        const numberFormat = toNumberFormat(qt.format);

        var index = sc?.state.resultTable?.columns.indexOf("Entity.MicroMacroTime.Sum");
        if (index == -1)
          index = sc?.state.resultTable?.columns.indexOf("MicroMacroTime.Sum");

        return new Finder.CellFormatter((cell: number, ctx) => {

          var worked = index != null && index != -1 ? ctx.row.columns[index] : undefined;

          return cell == undefined ? "" :
            cell == 0 ? <span className="try-no-wrap text-muted">{numberFormat.format(cell) + "\u00a0" + qt.unit}</span> :

              <span className={classes("try-no-wrap")} style={{ color: worked != undefined && worked != cell ? microMacroLeftColor : undefined }}>
                {numberFormat.format(cell) + "\u00a0" + qt.unit}
              </span>;

        }, false, "numeric-cell");
      }
    });

    Finder.formatRules.push({
      name: "Hours Aggregate",
      isApplicable: (qt, scl) => {
        if (qt == null)
          return false;

        if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(BillingQuery.LogsByUserAndDate))
          return false;

        if (!Finder.isFindable(WorkLogEntity, false))
          return false;


        return startsWithToken(qt, "WorkLogs") || startsWithToken(qt, "BillableWorkLogs") || startsWithToken(qt, "WorkLocation") || startsWithToken(qt, "InOffice");
      },
      formatter: (qt, sc) => {

        const numberFormat = toNumberFormat(qt.format);

        function handleOnClick(e: React.MouseEvent, ctx: Finder.CellFormatterContext) {
          e.preventDefault();
          const fop = sc!.state.resultFindOptions!;

          Finder.explore({
            queryName: startsWithToken(qt, "WorkLogs") ? WorkLogEntity :
              WorkLocationLogEntity,
            includeDefaultFilters: false,
            filterOptions: [
              ...Finder.toFilterOptions(fop.filterOptions.map(fop => withoutAggregate(fop)).map(fop => fop && withoutPinned(fop)).notNull()),
              ...fop.columnOptions.filter(c => c.token != null && c.token.queryTokenType != "Aggregate")
                .filter(c => startsWithToken(c.token!, "Date") || startsWithToken(c.token!, "User") || startsWithToken(c.token!, "Entity"))
                .map(c => ({
                  token: startsWithToken(c.token!, "Entity") ? "User" + c.token!.fullKey.after("Entity") : c.token!.fullKey,
                  operation: "EqualTo",
                  value: ctx.row.columns[fop.columnOptions.indexOf(c)]
                }) as FilterConditionOption),
              startsWithToken(qt, "InOffice") ? { token: WorkLocationLogEntity.token(a => a.workLocation), operation: 'DistinctTo', value: WorkLocation.value("Home") } : null
            ]
          });
        }

        return new Finder.CellFormatter((cell: number, ctx) => cell == undefined ? "" :
          cell == 0 ? <span className="try-no-wrap">{numberFormat.format(cell) + "\u00a0" + qt.unit}</span> :
            <a href="#" className="try-no-wrap" onClick={e => handleOnClick(e, ctx)}>{numberFormat.format(cell) + "\u00a0" + qt.unit}</a>, false, "numeric-cell");
      }
    });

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
        qt.fullKey.endsWith("BillableTime") || qt.fullKey.endsWith("IBOFTime") || qt.fullKey.endsWith("MicroMacroTime"),

      formatter: qt => {
        return new Finder.CellFormatter((cell: number | undefined) => cell == undefined ? "" : <span className="try-no-wrap">{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
      }
    });

    Finder.formatRules.push({
      name: "BillableHoursDuration",
      isApplicable: qt => qt.fullKey.endsWith("BillableTime"),
      formatter: qt => {
        return new Finder.CellFormatter((cell: number | undefined) => cell == undefined || cell == 0 ? "" : <span className="try-no-wrap" style={{ color: billableLeftColor }}>{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
      }
    });

    Finder.formatRules.push({
      name: "MicroMacroHoursDuration",
      isApplicable: qt => qt.fullKey.endsWith("MicroMacroTime"),
      formatter: qt => {
        return new Finder.CellFormatter((cell: number | undefined) => cell == undefined || cell == 0 ? "" : <span className="try-no-wrap" style={{ color: microMacroLeftColor }}>{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
      }
    });

    Finder.formatRules.push({
      name: "IBOFHoursDuration",
      isApplicable: qt => qt.fullKey.endsWith("IBOFTime"),
      formatter: qt => {
        return new Finder.CellFormatter((cell: number | undefined) => cell == undefined || cell == 0 ? "" : <span className="try-no-wrap" style={{ color: IBOFLeftColor }}>{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
      }
    });

    Constructor.registerConstructor(WorkLogEntity, async (props) => {
      var comment = !props?.task ? null :
        await Finder.inDB(props.task, TaskEntity.token(t => t.project.entity).mixin(ProjectTaskMixin).append(p => p.workLogCommentMandatory)) ? null : getToString(props.task);

      return WorkLogEntity.New({
        date: DateTime.local().startOf("day").toISODate()!,
        user: toLite(AuthClient.currentUser()),
        comment: comment!,
        ...props
      });
    });

    Operations.addSettings(new EntityOperationSettings(TaskOperation.Save, {
      onClick: eoc => Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, BillableChangeBehaviour.value("Ask"))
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
              .then(bl => bl && eoc.defaultClick(bl));
          }
          throw e;
        }),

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
        queryName: WorkLogEntity,
        filterOptions: [
          { token: WorkLogEntity.token(wl => wl.entity.creationDate), value: creationDate },
        ],
        includeDefaultFilters: false,
      });
    }

    Operations.addSettings(new EntityOperationSettings(WorkLogOperation.CloneAsFicticious, {
      icon: "copy",
      hideOnCanExecute: true,
      isVisible: () => false,
      contextual: { isVisible: () => true },
      contextualFromMany: { isVisible: () => true },
      commonOnClick: async (oc) => {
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
          if (oc instanceof ContextualOperationContext)
            oc.context.markRows({});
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
      hideOnCanExecute: true,
      contextualFromMany: {
        isVisible: coc => coc.context.container instanceof SearchControlLoaded ? !coc.context.container.props.findOptions.groupResults : true,
      }
    }));

    function findUsers(task: TaskEntity, user: Lite<UserEntity>) {

      return Finder.findMany({
        queryName: UserEntity, filterOptions: [
          { token: UserEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: task.project },
          { token: UserEntity.token(a => a.entity), operation: "DistinctTo", value: user },
        ]
      });
    }

    Operations.addSettings(new EntityOperationSettings(WorkLogOperation.CloneForUsers, {
      isVisible: () => false,
      hideOnCanExecute: true,
      onClick: eoc => Navigator.API.fetch(eoc.entity.task!)
        .then(task => findUsers(task, eoc.entity.user))
        .then(c => {
          if (c) {
            var creationDate = DateTime.local().toISO()!;
            eoc.onExecuteSuccess = async (pack) => {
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
                var creationDate = DateTime.local().toISO()!;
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
      hideOnCanExecute: true,
      onClick: eoc => CalendarModal.show(eoc.entity.date)
        .then(dates => {
          if (dates) {
            var creationDate = DateTime.local().toISO()!;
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
                var creationDate = DateTime.local().toISO()!;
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
                var creationDate = DateTime.local().toISO()!;
                coc.onContextualSuccess = report => {
                  showCloneDatesResults(creationDate)
                    .then(() => coc.context.markRows(report.errors));
                };
                coc.defaultClick(dates, creationDate);
              }
            }))
      }
    }));

    Operations.addSettings(new EntityOperationSettings(WorkLogOperation.Approve, {
      icon: "check",
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(WorkLogOperation.Reject, {
      icon: "xmark",
      hideOnCanExecute: true,
      onClick: async (coc) => {
        var model = await Navigator.view(WorkLogAssessmentModel.New(), { modalSize: 'md' });
        if (model == null)
          return;
        coc.defaultClick(model);
      },
      contextual: {
        onClick: async (coc) => {
          var model = await Navigator.view(WorkLogAssessmentModel.New(), { modalSize: 'md' });
          if (model == null)
            return;
          coc.defaultClick(model);
        }
      },
      contextualFromMany: {
        onClick: async (coc) => {
          var model = await Navigator.view(WorkLogAssessmentModel.New(), { modalSize: 'md' });
          if (model == null)
            return;
          coc.defaultClick(model);
        }
      }
    }));

    Operations.addSettings(new EntityOperationSettings(WorkLogOperation.RecalculateBillable, {
      icon: "gears",
      hideOnCanExecute: true,
      isVisible: (ctx) => false,
      contextual: { isVisible: coc => true },
      contextualFromMany: { isVisible: coc => true },
    }));

    Operations.addSettings(new EntityOperationSettings(WorkLogOperation.SyncWorkPlans, {
      hideOnCanExecute: true,
      onClick: async (coc) => {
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

        var date = await AutoLineModal.show({ type: { name: "DateOnly" }, message: "Minimaldatum wählen", title: "Minimaldatum", initialValue: DateTime.local().toISODate()! });

        if (date == undefined)
          return;

        var plan = SyncWorkPlanModel.New({
          task: task,
          creationDate: DateTime.local().toISO()!,
          minDate: date,
        });

        await coc.defaultClick(plan);
      }
    }));

    Operations.addSettings(new EntityOperationSettings(WorkLogOperation.SetOrderPosition, {
      hideOnCanExecute: true,
      isVisible: () => false,
      contextual: { isVisible: () => true },
      icon: "right-left",

      commonOnClick: async eoc => {
        var entity = await eoc.getEntity();
        var project = await Finder.inDB(entity.task, TaskEntity.token(t => t.project));
        if (project == null)
          return;
        var op = await OrdersClient.findProjectOrderPosition(project);
        return op && eoc.defaultClick(op);
      },

      contextualFromMany: {
        isVisible: () => true,
        onClick: coc => findOrderPositionForLites(coc.context.lites as Lite<WorkLogEntity>[]).then(op => op && coc.defaultClick(op)),
      }
    }));

    Operations.addSettings(new ContextualOperationSettings(WorkLogOperation.SetBillableLabelAndRecalculate, {
      hideOnCanExecute: true,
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
        var synchronizationTypePromise = Finder.inDB(project, ProjectEntity.token(a => a.entity).mixin(ProjectTaskMixin).append(p => p.syncIntegration!.synchronizationType));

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
              throw new Error(TaskMessage.Project0HasNoLabelsWithTypeBillable.niceToString(getToString(project)));

            var clear = newLite(LabelEntity, -1, " - none - ");

            var lites = table.rows.map(a => a.entity!);
            lites.push(clear);

            return synchronizationTypePromise.then(st => SelectorModal.chooseLite(LabelEntity, lites, {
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
      hideOnCanExecute: true,
      alternatives: eoc => [
        EntityOperations.andClose(eoc),
        andClone(eoc),
        EntityOperations.andNew(eoc, false),
      ]
    }));

    function andClone(eoc: EntityOperationContext<WorkLogEntity>): AlternativeOperationSetting<WorkLogEntity> {

      return ({
        name: "andClone",
        text: WorkLogMessage._0AndClone.niceToString(eoc.textOrNiceName()),
        icon: "clone",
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
        pinned: { column: 0, row: 2, active: "WhenHasValue" }
      },
      {
        token: WorkLogEntity.token(bl => bl.entity.billable!.orderPosition),
        pinned: { column: 1, row: 2, active: "WhenHasValue" }
      }
    ];

    Finder.addSettings({
      queryName: WorkLogEntity,
      modalSize: "xl",
      showContextMenu: fp => true,
      defaultFilters: [
        {
          token: WorkLogEntity.token(wl => wl.user),
          pinned: { column: 0, row: 0, active: "WhenHasValue" }
        },
        {
          token: WorkLogEntity.token(wl => wl.user).expression("PlanningGroups").any(),
          pinned: { column: 1, row: 0, active: "WhenHasValue" }
        },
        {
          token: WorkLogEntity.token(wl => wl.entity.task!.entity!.project),
          pinned: { column: 2, row: 0, active: "WhenHasValue" }
        },
        {
          token: WorkLogEntity.token(wl => wl.task),
          pinned: { column: 3, row: 0, active: "WhenHasValue" }
        },
        {
          token: WorkLogEntity.token(bl => bl.date),
          operation: "GreaterThanOrEqual",
          pinned: { label: () => ProjectMessage.From.niceToString(), column: 0, row: 1, active: "WhenHasValue" }
        },
        {
          token: WorkLogEntity.token(bl => bl.date),
          operation: "LessThanOrEqual",
          pinned: { label: () => ProjectMessage.To.niceToString(), column: 1, row: 1, active: "WhenHasValue" }
        },
        {
          token: WorkLogEntity.token(wl => wl.state),
          pinned: { column: 2, row: 1, active: "WhenHasValue" }
        },
        {
          token: "Locked",
          pinned: { column: 3, row: 1, active: "WhenHasValue" }
        },
        ...orderPositionFilters,
      ],
      defaultAggregates: [{
        token: WorkLogEntity.token(a => a.duration).sum(),
        summaryToken: WorkLogEntity.token(a => a.duration).sum()
      }],
      hiddenColumns: [
        { token: "Entity.Warning" },
        { token: "Entity.RejectComment" },
        { token: "Entity.Locked" },
        WorkLogEntity.tryMemberInfo(a => a.isFicticious) ? { token: "Entity.IsFicticious" } : null
      ].notNull(),
      formatters: {
        "Locked": new Finder.CellFormatter((cell) => <RenderWorkLogLocked locked={cell} />, false, "centered-cell"),
        "State": new Finder.CellFormatter((cell, ctx) => {

          var index = ctx.columns.indexOf("Entity.RejectComment");
          var rejectComment = ctx.row.columns[index];
          return <div className="text-center"> <RenderWorkLogState state={cell} title={rejectComment} /></div>;
        }, true)
      },
      rowAttributes: (row, sc) => {
        var warning = sc.tryGetRowValue(row, WorkLogEntity.token(a => a.entity.warning));
        var isFicticious = sc.tryGetRowValue(row, WorkLogEntity.token(a => a.entity.isFicticious));

        function warningClasses() {
          return warning?.value == null ? undefined :
            warning.value == "Overlapping" ? "text-danger fw-bold" :
              warning.value == "ExceedsConsecutiveTimeLimit" ? "text-warning fw-bold" :
                warning.value == "ExceedsCustomerLimitPerDay" ? "text-info fw-bold" :
                  "fw-bold";
        }

        return {
          className: classes(warningClasses(), isFicticious?.value ? "opacity-50" : ""),
          title: warning?.value == undefined ? undefined : DayLogWarning.niceToString(warning.value),
        };
      }
    });

    Finder.addSettings({
      queryName: WorkLogReminderEntity,
      defaultFilters: [
        {
          token: WorkLogReminderEntity.token(wlr => wlr.user),
          pinned: { column: 0, active: "WhenHasValue" }
        }
      ]
    });

    TasksClient.taskCardElements.insertAt(3,
      ti => ti.workLogs > 0 &&
        <li title={WorkLogEntity.nicePluralName()}>
          <FontAwesomeIcon icon="hourglass" /> <span>&nbsp;{toNumberFormat("0.##").format(ti.workLogs)}</span>
        </li>);

    DocumentsClient.start();
    ScriptsClient.start();
  }

  export async function findOrderPositionForLites(entities: Lite<WorkLogEntity>[]): Promise<Lite<OrderPositionEntity> | undefined> {
    const tables = await Promise.all(entities.groupsOf(100).map(a => Finder.getResultTable({
      queryName: WorkLogEntity,
      includeDefaultFilters: false,
      filterOptions: [{ token: WorkLogEntity.token(a => a.entity), operation: "IsIn", value: entities }],
      groupResults: true,
      columnOptions: [{
        token: WorkLogEntity.token(a => a.entity.task.entity?.project),
      }],
      columnOptionsMode: "ReplaceAll"
    })));

    var projects = tables.flatMap(t => t.rows.map(r => r.columns[0] as Lite<ProjectEntity>)).distinctBy(a => a.id!.toString());

    const project = await SelectorModal.chooseLite(ProjectEntity, projects);

    if (project == null)
      return undefined;

    return OrdersClient.findProjectOrderPosition(project);
  }


  export module API {
    export function billableDay(request: BillableDayRequestModel): Promise<Array<BillableWorkLogDTO>> {
      return ajaxPost({ url: "/api/billableDay" }, request);
    }

    export function workLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: number; }> {
      return ajaxPost({ url: "/api/workLogs" }, calendarModel);
    }

    export function workLocationLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: WorkLocationLogEntity; }> {
      return ajaxPost({ url: "/api/workLocationLogs" }, calendarModel);
    }

    export function getTypeHours(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: {[type: string]: number} }> {
      return ajaxPost({ url: "/api/getTypeHours" }, calendarModel);
    }

    export function dayStates(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: DayState; }> {
      return ajaxPost({ url: "/api/dayStates" }, calendarModel);
    }

    export function workDay(request: WorkDayRequestModel): Promise<Array<WorkLogProject>> {
      return ajaxPost({ url: "/api/workDay" }, request);
    }

    export function getProjects(request: Array<Lite<WorkLogEntity>>): Promise<Array<Lite<ProjectEntity>>> {
      return ajaxPost({ url: "/api/workLogs/projects" }, request);
    }

    export function translateComment(text: string): Promise<string | null> {
      return ajaxPost({ url: `/api/workLogs/translateComment` }, text);
    }

    export function orderPositionInfo(request: OrderPositionInfoRequest): Promise<OrderPositionInfoResponse> {
      return ajaxPost({ url: "/api/orderPositionInfo" }, request);
    }

    export function hrOverview(model: HROverviewModel): Promise<UserWorkLogOverview[]> {
      return ajaxPost({ url: "/api/worklogs/hrOverview" }, model);
    }

    export function exportWorkLogOverviewToExcel(model: HROverviewModel): void {
      ajaxPostRaw({ url: `/api/worklogs/exportWorkLogOverviewToExcel`}, model)
        .then(response => saveFile(response));
    }
  }

  export interface UserWorkLogOverview{
    user: string;
    billable: number;
    ibof: number;
    micro: number;
    macro: number;
  }

  export interface OrderPositionInfoResponse {
    behaviour: BillableBehaviour;
    orderPositions: OrderPositionInfoElement[];
  }

  export interface OrderPositionInfoElement {
    orderPosition: Lite<OrderPositionEntity>;
    maxTime: number | null;
    consumedTime: number | null;
    order: Lite<OrderProjectEntity>;
    orderConsumedPercentage: number | null;
    state: OrderPositionState;
  }

  export interface OrderPositionInfoRequest {
    orderPosition?: Lite<OrderPositionEntity>;
    task?: Lite<TaskEntity>;
    user?: Lite<UserEntity>;
  }

  export interface WorkLogProject {
    workLog: WorkLogEntity;
    project?: Lite<ProjectEntity>;
    orderPositionType?: OrderPositionType;
  }

  function startsWithToken(t: QueryToken, tokenStart: string) {
    return t.fullKey == tokenStart || t.fullKey.startsWith(tokenStart + ".");
  }

  export interface BillableWorkLogDTO {
    workLog: WorkLogEntity;
    task?: Lite<TaskEntity>;
    order: Lite<OrderProjectEntity>;
    customer: CustomerEntity;
    orderPositionType?: OrderPositionType;
  }

  export interface DayState {
    userDayState?: UserDayStateEntity;
    state?: WorkLogState;
    exceedsConsecutiveTime: boolean;
  }

}

export const billableLeftColor = "forestgreen";
export const IBOFLeftColor = "#ae00ff";
export const microMacroLeftColor = "#39cbcb";
export const notBillableLeftColor = "blue";

export function getOrderPositionTypeToColor(type?: OrderPositionType): "forestgreen" | "#ae00ff" | "#39cbcb" | "blue" | undefined {
  return type == null ? undefined :
    type == OrderPositionType.value('Billable') ? billableLeftColor :
      type == OrderPositionType.value('IBOF') ? IBOFLeftColor :
        type == OrderPositionType.value('MicroMacro') ? microMacroLeftColor :
          type == OrderPositionType.value('NotBillable') ? notBillableLeftColor : undefined;
}

export function CurrentBillableRule(p: { ctx: StyleContext, task: TaskEntity, user: Lite<UserEntity>, setRefreshCount: () => void, refreshCount?: number; extraHelpText?: React.ReactNode }): React.JSX.Element {

  var targetTask = (!p.task.isNew ? toLite(p.task) : p.task.fromTaskRelationship == "Child" ? p.task.fromTask : null);

  //Task : ["Bug", "Color:Green",   "Size:Big"]

  //Rule: ["Color:Orange"]

  var parentLabelsWithoutType = Finder.useInDBList(p.task, TaskEntity.token(t => t.entity).expression<TaskEntity>("ParentTask").expression<Lite<LabelEntity>[]>("InheritedLabelsWithoutType").element(), [p.task, p.refreshCount])?.notNull();
  var parentLabelsWithType = Finder.useInDBList(p.task, TaskEntity.token(t => t.entity).expression<TaskEntity>("ParentTask").expression<Lite<LabelEntity>[]>("InheritedLabelsWithType").element(), [p.task, p.refreshCount])?.notNull()
    .groupBy(l => (l.model as LabelLiteModel).type!, a => a.id!.toString());

  var labels = p.task.labels.map(mle => mle.element).map(a => toLite(a));

  var currentLabelsWithoutType = labels.filter(l => (l.model as LabelLiteModel).type == null);
  var currentLabelsWithType = labels.filter(l => (l.model as LabelLiteModel).type != null).groupBy(l => (l.model as LabelLiteModel).type!, a => a.id!.toString());

  var labelsWithoutType = [...currentLabelsWithoutType, ...(parentLabelsWithoutType ?? [])].distinctBy(a => a.id!.toString());
  var labelsWithType = [...currentLabelsWithType, ...(parentLabelsWithType ?? [])].distinctBy(a => a.key.id!.toString()); //Get first the current then the inherited

  var findOptions: FindOptions = {
    queryName: BillingRuleEntity,
    filterOptions: [
      { token: BillingRuleEntity.token(a => a.billingScript.entity!.project), value: p.task.project },
      {
        groupOperation: "Or",
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifUserGroup), operation: "EqualTo", value: null },
          { token: BillingRuleEntity.token(a => a.entity.ifUserGroup!.entity!.users).any(), operation: "EqualTo", value: p.user }
        ]
      },
      {
        groupOperation: "Or",
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifTask), operation: "EqualTo", value: null },
          { token: BillingRuleEntity.token(a => a.entity.ifTask).expression<TaskEntity[]>("DescendantTasks").any(), operation: "EqualTo", value: targetTask }
        ]
      },
      {
        groupOperation: "Or",
        token: BillingRuleEntity.token(a => a.entity.ifLabels).all(),
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifLabels).all(), operation: "IsIn", value: labelsWithoutType },
          {
            groupOperation: "And",
            filters: [
              { token: BillingRuleEntity.token(a => a.entity.ifLabels).all().append(l => l.entity?.type), operation: "DistinctTo", value: null },
              { token: BillingRuleEntity.token(a => a.entity.ifLabels).all().append(l => l.entity?.type), operation: "IsIn", value: labelsWithType.map(a => a.key) },
            ]
          },
        ]
      },
      ...(labelsWithType.map(gr => softCast<FilterGroupOption>({
        groupOperation: "Or",
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifLabels).notAny().append(a => a.entity!.type), operation: "EqualTo", value: gr.key },
          { token: BillingRuleEntity.token(a => a.entity.ifLabels).any(), operation: "IsIn", value: gr.elements },
        ]
      })) ?? [])
    ],
    orderOptions: [
      { token: BillingRuleEntity.token(a => a.entity.order), orderType: "Ascending" }
    ],
  };

  var query = Finder.useQuery(labelsWithoutType == null ? null : {
    ...findOptions,
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: BillingRuleEntity.token(a => a.entity) },
      { token: BillingRuleEntity.token(a => a.billingScript) }
    ],
    pagination: { mode: "Firsts", elementsPerPage: 1 }
  }, [p.refreshCount], { avoidReset: true });

  var billingScript = Finder.useInDB(p.task, TaskEntity.token(t => t.project).expression<BillingScriptEntity>("BillingScript"), [p.task]);

  var result = query === null ? undefined : ({ rule: query?.rows[0]?.entity ?? null, billingScript: query?.rows[0]?.columns[1] });
  return (
    <FormGroup ctx={p.ctx}
      label={BillingRuleEntity.niceName()}
      helpText={p.extraHelpText} >
      {inputId => result == undefined || billingScript == undefined ?
        <div className={classes(p.ctx.formControlClass, "sf-entity-line-entity")}>…</div> :
        <a id={inputId}
          href="#" onClick={e => {

            Finder.explore(findOptions);

            e.preventDefault();
            Navigator
              .view(billingScript!, { extraProps: { test: { user: p.user, task: toLite(p.task) }, billableRule: result!.rule } })
              .then(() => p.setRefreshCount());
          }}
          className={classes(p.ctx.formControlClass, "sf-entity-line-entity")}
          title={p.ctx.titleLabels ? JavascriptMessage.navigate.niceToString() : undefined}>
          {result.rule ? getToString(result.rule) : BillingRuleMessage.NoRuleFound.niceToString()}
        </a>
      }
    </FormGroup>
  );
}


export function CurrentBillableRulePickUser(p: { ctx: StyleContext, task: TaskEntity, setRefreshCount: () => void, refreshCount?: number; }): React.JSX.Element {

  var countUserGroup = useAPI(() => Finder.getQueryValue(BillingRuleEntity,
    [
      { token: BillingRuleEntity.token(br => br.billingScript.entity!.project), value: p.task.project },
      { token: BillingRuleEntity.token(br => br.ifUserGroup), operation: "DistinctTo", value: null },
    ]), [p.task]);

  const [user, setUser] = React.useState(() => toLite(AuthClient.currentUser()));

  return (
    <CurrentBillableRule ctx={p.ctx} task={p.task}
      setRefreshCount={p.setRefreshCount}
      user={user}
      refreshCount={p.refreshCount}
      extraHelpText={!countUserGroup ?
        TaskMessage.ThisRuleWillApplyToNewWorkLogs.niceToString() :
        TaskMessage.ThisRuleWillApplyToNewWorkLogsFrom01.niceToString().formatHtml(Navigator.renderLite(user), <a href="#"
          onClick={e => {
            e.preventDefault();
            Finder.find<UserEntity>({
              queryName: UserEntity,
              filterOptions: [{
                token: UserEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(),
                value: p.task.project,
                pinned: { active: "Checkbox_Checked", label: () => ProjectMemberEntity.nicePluralName() }
              }]
            }).then(u => u && setUser(u));
          }}
        >{TaskMessage.Change.niceToString()}</a>)}
    />
  );
}


export function RenderWorkLogState(p: { state?: WorkLogState; title?: string | undefined; }): React.JSX.Element | null {
  if (!p.state)
    return null;

  var icon: IconProp = p.state == WorkLogState.value('Draft') ? "question-circle" :
    p.state == WorkLogState.value('Approved') ? "check" : "xmark";
  var color = p.state == WorkLogState.value('Draft') ? "gray" :
    p.state == WorkLogState.value('Approved') ? "ProjectClient.green" : "ProjectClient.red";

  return (<FontAwesomeIcon icon={icon} color={color} title={p.title} />);
}

export function RenderWorkLogLocked(p: { locked?: boolean; title?: string | undefined; }): React.JSX.Element {
  return (<FontAwesomeIcon icon={p.locked ? "lock" : "lock-open"} color={p.locked ? "black" : "orange"} title={p.title} />);
}

declare module '../Meros.Tasks/TasksClient' {
  export namespace TasksClient {
    interface TaskInfo {
      workLogs: number;
    }
  }
}
