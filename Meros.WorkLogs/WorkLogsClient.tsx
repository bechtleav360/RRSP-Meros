import * as React from 'react';
import { RouteObject } from 'react-router';
import { DateTime } from 'luxon';
import { Tab } from 'react-bootstrap';
import { ajaxPost, ValidationError, ServiceError } from '@framework/Services';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { Constructor } from '@framework/Constructor';
import { Operations, AlternativeOperationSetting, EntityOperationContext, EntityOperationSettings, ContextualOperationContext, ContextualOperationSettings } from '@framework/Operations';
import { ImportComponent } from '@framework/ImportComponent';
import { Lite, toLite, getToString, is } from '@framework/Signum.Entities';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import SelectorModal from '@framework/SelectorModal';
import { getQueryKey, newLite, PropertyRoute, toNumberFormat } from '@framework/Reflection';
import { classes, ifError } from '@framework/Globals';
import { EntityOperations } from '@framework/Operations/EntityOperations';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { EntityLink, FilterOption, SearchControl, SearchControlLoaded, SearchValueLine } from '@framework/Search';
import { ProjectClient } from '../Meros.Project/ProjectClient';
import { BillableChangeBehaviour, BillableDayRequestModel, BillingQuery, CalendarModelEntiy, DayLogWarning, SyncWorkPlanModel, TypicalDayEmbedded, UserDayStateEntity, WorkDayRequestModel, WorkLocation, WorkLocationLogEntity, WorkLogAlert, WorkLogAssessmentModel, WorkLogBillingType, WorkLogEntity, WorkLogMessage, WorkLogOperation, WorkLogReminderChangeEntity, WorkLogReminderEntity, WorkLogState } from './Meros.WorkLogs';
import { FilterConditionOption, QueryToken, withoutAggregate, withoutPinned } from '@framework/FindOptions';
import { LabelEntity, LabelKind, ProjectTaskMixin, TaskEntity, TaskMessage, TaskOperation, TaskState } from '../Meros.Tasks/Meros.Tasks';
import { hoursToDuration } from './Templates/DurationLine';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { ProjectEntity, ProjectMessage } from '../Meros.Project/Meros.Project';
import CalendarModal from './MultiCalendar';
import AutoLineModal from '@framework/AutoLineModal';
import { Color } from '@framework/Basics/Color';
import { TasksClient } from '../Meros.Tasks/TasksClient';
import { BillableBehaviour, BillingRuleEntity } from './Scripts/Meros.WorkLogs.Scripts';
import { CurrentBillableRulePickUser, billableLeftColor, productiveLeftColor } from './Templates/WorkLog';
import { OrderEntity, OrderPositionEntity, OrderPositionState, OrderPositionType } from '../Meros.Project/Orders/Meros.Project.Orders';
import { OrdersClient } from '../Meros.Project/Orders/OrdersClient';
import { BillingDocumentEntity } from './Documents/Meros.WorkLogs.Documents';
import { DocumentsClient } from './Documents/DocumentsClient';
import { ScriptsClient } from './Scripts/ScriptsClient';
import { CustomerEntity } from '../Meros.Project/Customers/Meros.Project.Customers';
import * as OrderPosition from '../Meros.Project/Orders/Templates/OrderPosition';
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';

export namespace WorkLogsClient {

    export const defaultGray = "rgb(248, 249, 250)";

    export function start(options: { routes: RouteObject[]; }): void {

        ChangeLogClient.registerChangeLogModule("Meros.WorkLogs", () => import("./Changelog"));

        options.routes.push({ path: "/billableDay/:userId?/:date?", element: <ImportComponent onImport={() => import("./BillableDay/BillableDayPage")} /> });
        options.routes.push({ path: "/calendar/:userId?/:date?", element: <ImportComponent onImport={() => import("./Calendar/CalendarPage")} /> });

        Navigator.addSettings(new EntitySettings(WorkLogEntity, w => import('./Templates/WorkLog'), {
            modalSize: "md",
            onCreateNew: oldPack => Constructor.constructPack(WorkLogEntity, { date: oldPack.entity.date, user: oldPack.entity.user }),
        }));
        Navigator.addSettings(new EntitySettings(WorkLocationLogEntity, t => import('./Templates/WorkLocationLog'), { isCreable: 'Never' }));

        Navigator.addSettings(new EntitySettings(WorkLogReminderEntity, t => import('./Templates/WorkLogReminder')));
        Navigator.addSettings(new EntitySettings(WorkLogReminderChangeEntity, t => import('./Templates/WorkLogReminderChange')));

        Navigator.addSettings(new EntitySettings(TypicalDayEmbedded, a => import('./TypicalDay')));

        Navigator.getSettings(OrderEntity)!.overrideView((rep) => {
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
                    p.ctx.value.Type == "Order" ? { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition.entity!.order), value: p.ctx.value } :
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
                p.ctx.value.Type == "Order" ? { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition.entity!.order), value: p.ctx.value } : { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), value: p.ctx.value },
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
            name: "Productive Time Aggregate",
            isApplicable: (qt, scl) => {
                if (qt == null)
                    return false;

                if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(WorkLogEntity))
                    return false;

                return startsWithToken(qt, "Entity.ProductiveTime");
            },
            formatter: (qt, sc) => {

                const numberFormat = toNumberFormat(qt.format);

                var index = sc?.state.resultTable?.columns.indexOf("Entity.ProductiveTime.Sum");
                if (index == -1)
                    index = sc?.state.resultTable?.columns.indexOf("ProductiveTime.Sum");

                return new Finder.CellFormatter((cell: number, ctx) => {

                    var worked = index != null && index != -1 ? ctx.row.columns[index] : undefined;

                    return cell == undefined ? "" :
                        cell == 0 ? <span className="try-no-wrap text-muted">{numberFormat.format(cell) + "\u00a0" + qt.unit}</span> :

                            <span className={classes("try-no-wrap")} style={{ color: worked != undefined && worked != cell ? productiveLeftColor : undefined }}>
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
                qt.fullKey.endsWith("BillableTime") || qt.fullKey.endsWith("ProductiveTime"),

            formatter: qt => {
                return new Finder.CellFormatter((cell: number | undefined) => cell == undefined ? "" : <span className="try-no-wrap">{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
            }
        });

        Finder.formatRules.push({
            name: "HoursDuration",
            isApplicable: qt => qt.fullKey.endsWith("BillableTime"),
            formatter: qt => {
                return new Finder.CellFormatter((cell: number | undefined) => cell == undefined || cell == 0 ? "" : <span className="try-no-wrap" style={{ color: billableLeftColor }}>{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
            }
        });

        Finder.formatRules.push({
            name: "HoursDuration",
            isApplicable: qt => qt.fullKey.endsWith("ProductiveTime"),
            formatter: qt => {
                return new Finder.CellFormatter((cell: number | undefined) => cell == undefined || cell == 0 ? "" : <span className="try-no-wrap" style={{ color: productiveLeftColor }}>{hoursToDuration(cell) + "\u00a0" + qt.unit}</span>, false, "numeric-cell");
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

            commonOnClick: eoc => eoc.getEntity().then(e => SelectorModal.chooseEnum(WorkLogBillingType, WorkLogBillingType.values(), {
                size: 'sm',
                title: WorkLogBillingType.niceTypeName(),
                message: WorkLogBillingType.niceTypeName(),
            }
            ).then(async (t) => {
                if (t == undefined)
                    return;
                if (t == 'NotBillable')
                    return eoc.defaultClick(null);
                if (t == 'Billable') {
                    var project = await Finder.inDB(e.task, TaskEntity.token(t => t.project));
                    if (project == null)
                        return;
                    return OrdersClient.findProjectOrderPosition(project).then(op => op && eoc.defaultClick(op));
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
                pinned: { column: 0, active: "WhenHasValue" }
            },
            {
                token: WorkLogEntity.token(bl => bl.entity.billable!.orderPosition),
                pinned: { column: 1, active: "WhenHasValue" }
            }
        ];

        Finder.addSettings({
            queryName: WorkLogEntity,
            showContextMenu: fp => true,
            defaultFilters: [
                {
                    token: WorkLogEntity.token(wl => wl.user),
                    pinned: { column: 0, active: "WhenHasValue" }
                },
                {
                    token: WorkLogEntity.token(wl => wl.user).expression("PlanningGroups").any(),
                    pinned: { column: 1, active: "WhenHasValue" }
                },
                {
                    token: WorkLogEntity.token(wl => wl.entity.task!.entity!.project),
                    pinned: { column: 2, active: "WhenHasValue" }
                },
                {
                    token: WorkLogEntity.token(wl => wl.task),
                    pinned: { column: 3, active: "WhenHasValue" }
                },
                ...orderPositionFilters,
                {
                    token: WorkLogEntity.token(bl => bl.date),
                    operation: "GreaterThanOrEqual",
                    pinned: { label: "From", column: 0, active: "WhenHasValue" }
                },
                {
                    token: WorkLogEntity.token(bl => bl.date),
                    operation: "LessThanOrEqual",
                    pinned: { label: "To", column: 1, active: "WhenHasValue" }
                },
                {
                    token: WorkLogEntity.token(wl => wl.state),
                    pinned: { column: 2, active: "WhenHasValue" }
                },
                {
                    token: "Locked",
                    pinned: { column: 2, active: "WhenHasValue" }
                },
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
            rowAttributes: (row, columns) => {
                var index = columns.indexOf("Entity.Warning");
                var warning = row.columns[index] as DayLogWarning | undefined;
                var isFicticious = row.columns[columns.indexOf("Entity.IsFicticious")] as boolean | undefined;

                function warningClasses() {
                    return warning == undefined ? undefined : warning == "Overlapping" ? "text-danger fw-bold" :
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

        export function billableWorkLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: number; }> {
            return ajaxPost({ url: "/api/billableWorkLogs" }, calendarModel);
        }

        export function productiveWorkLogs(calendarModel: CalendarModelEntiy): Promise<{ [date: string]: number; }> {
            return ajaxPost({ url: "/api/productiveWorkLogs" }, calendarModel);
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
    }

    export interface OrderPositionInfoResponse {
        behaviour: BillableBehaviour;
        orderPositions: OrderPositionInfoElement[];
    }

    export interface OrderPositionInfoElement {
        orderPosition: Lite<OrderPositionEntity>;
        maxTime: number | null;
        consumedTime: number | null;
        order: Lite<OrderEntity>;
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
        order: Lite<OrderEntity>;
        customer: CustomerEntity;
        orderPositionType?: OrderPositionType;
    }

    export interface DayState {
        userDayState?: UserDayStateEntity;
        state?: WorkLogState;
        exceedsConsecutiveTime: boolean;
    }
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
