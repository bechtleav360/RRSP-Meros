import * as React from 'react'
import { RouteObject } from 'react-router'
import { Route } from 'react-router'
import { DateTime } from 'luxon'
import { ajaxPost, ajaxGet, ajaxPostRaw, saveFile, ValidationError } from '@framework/Services';
import { EntitySettings, ViewPromise } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import { EntityOperationSettings, ConstructorOperationSettings, ContextualOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import { FetchInState } from '@framework/Lines/Retrieve'
import { defaultExecuteEntity } from '@framework/Operations/EntityOperations'
import { getMixin, Entity, Lite, toLite, SearchMessage, EntityPack, getToString, isEntityPack, isEntity, isLite } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { FileEmbedded, FileEntity } from '@extensions/Signum.Files/Signum.Files'
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient';
import { ValueLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, TypeContext } from '@framework/Lines'
import ValueLineModal from '@framework/ValueLineModal'
import {
  OrderEntity, OrderPositionEntity, BillingDocumentOperation, BillingDocumentEntity, BillableDayRequestModel, CustomerEntity,
  BillingDocumentMessage, OrderPositionOperation, OrderOperation, OrderPositionState, BillingRuleEntity, BillableBehaviour,
  OrderState, OrderMessage, BillableUserGroupEntity,
  ResourceLedgerEntity, DelimitationLineEntity, DelimitationDocumentEntity, DelimitationDocumentOperation,
  ResourceLedgerOperation, ResourceLedgerMoveHourModel, OrderTemplateMixin, BillingDocumentState, ExternalBillableConceptEntity,
  OrderPositionBudgetModel, BillingScriptEntity, OrderBudgetModel, OrderPositionType, CustomerOperation, 
} from './Agile360.Billing'
import * as Constructor from '@framework/Constructor'
import {
  WorkLogEntity, TaskEntity, ProjectEntity, WorkLogMessage, WorkDayRequestModel, DayLogWarning, TaskMessage,
  WorkLocationLogEntity, BillingQuery
} from '../Working/Agile360.Working';
import { SearchControlLoaded, FilterOption, FindOptionsParsed } from '@framework/Search';
import { getQueryKey, getTypeInfo, toNumberFormat } from '@framework/Reflection';
import { FilterConditionOption, QueryToken, isFilterGroupOption, FilterGroupOption, withoutAggregate, isPrefix, withoutPinned, mapFilterTokens } from '@framework/FindOptions';
import { ImportComponent } from '@framework/ImportComponent'
import * as WorkingClient from '../Working/WorkingClient';
import { FilterGroupOperation } from '@framework/Signum.DynamicQuery';
import * as QuickLinks from '@framework/QuickLinks';
import { currentUser } from '@extensions/Signum.Authorization/AuthClient';
import BillingDocument from './Templates/BillingDocument';
import SelectorModal from '@framework/SelectorModal';
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import DelimitationDocument from './Templates/DelimitationDocument';
import StackedProgressBar from '../ProMT/Templates/StackedProgressBar';
import { classes, ifError } from '@framework/Globals';

export function start(options: { routes: RouteObject[] }) {
  options.routes.push({ path: "/billableDay/:userId?/:date?", element: <ImportComponent onImport={() => import("../Billing/BillableDay/BillableDayPage")} /> });
  Navigator.addSettings(new EntitySettings(OrderEntity, a => import('./Templates/Order')));
  Navigator.addSettings(new EntitySettings(OrderPositionEntity, a => import('./Templates/OrderPosition')));
  Navigator.addSettings(new EntitySettings(ExternalBillableConceptEntity, a => import('./Templates/ExternalBillableConcept')));
  Navigator.addSettings(new EntitySettings(BillingDocumentEntity, t => import('./Templates/BillingDocument'), { isCreable: 'Never' }));
  Navigator.addSettings(new EntitySettings(ResourceLedgerEntity, t => import('./Templates/ResourceLedger'),));
  Navigator.addSettings(new EntitySettings(ResourceLedgerMoveHourModel, t => import('./Templates/ResourceLedgerMoveHour'),));
  Navigator.addSettings(new EntitySettings(DelimitationDocumentEntity, t => import('./Templates/DelimitationDocument'), { isCreable: 'Never' }));
  Navigator.addSettings(new EntitySettings(DelimitationLineEntity, t => import('./Templates/DelimitationLine'), { modalSize: "md" }));
  Navigator.addSettings(new EntitySettings(CustomerEntity, t => import('./Templates/Customer')));
  Navigator.addSettings(new EntitySettings(BillingRuleEntity, b => import('./Templates/BillingRule'), {
    onView: async (br) => {
      var script = isEntityPack(br) ? br.entity.billingScript :
        isEntity(br) ? br.billingScript :
          (await Finder.inDB(br, BillingRuleEntity.token(br => br.billingScript)));

      var lite = isEntityPack(br) ? toLite(br.entity) :
        isEntity(br) ? toLite(br) :
          br;

      await Navigator.view(script!, { extraProps: { billableRule: lite } });

      return undefined;
    }
  }));
  Navigator.addSettings(new EntitySettings(BillingScriptEntity, b => import('./Templates/BillingScript'), { modalSize: 'xl' }));
  Navigator.addSettings(new EntitySettings(BillableUserGroupEntity, b => import('./Templates/BillableUserGroup')));


  // override label
  var hasBillingAccess = BillingScriptEntity.tryTypeInfo() != null;
  var billingScript = useAPI(() => !hasBillingAccess ? Promise.resolve(null) : fetchEntities({
    queryName: BillingScriptEntity,
    filterOptions: [{ token: BillingScriptEntity.token(a => a.project), value: ctx.value.project }],
  }), [ctx.value.project])?.firstOrNull(); // for standard user with billing: could have access to type but not in this project

  {
    hasBillingAccess &&
    <div className="col-sm-6">
      <SearchValueLine ctx={ctx} findOptions={{
        queryName: BillingScriptEntity,
        filterOptions: [
          { token: BillingScriptEntity.token(a => a.entity.billingRules).any().append(br => br.ifLabels).any(), value: ctx.value }
        ]
      }} create onCreate={() => {
        if (billingScript) {
          billingScript?.billingRules.push(newMListElement(BillingRuleEntity.New({
            billingScript: toLite(billingScript),
            ifLabels: [newMListElement(toLite(ctx.value))]
          })));
          return Navigator.view(billingScript);
        }
        return Promise.resolve(null);
      }
      } />
    </div>
  }
  // override label

  // extend task
  {
    !ctx.value.isNew && <SearchValueLine ctx={ctx4} create
      findOptions={{ queryName: WorkLogEntity, filterOptions: [{ token: WorkLogEntity.token(a => a.task), value: ctx.value }] }}
      valueToken={WorkLogEntity.token(a => a.duration).sum()}
      label={() => WorkLogEntity.nicePluralName()}
    />
  }
  {
    BillingRuleEntity.tryTypeInfo() && <>
      <hr />
      <div className="lead">{ProjectMessage.Billing.niceToString()}</div>
      <CurrentBillableRulePickUser ctx={ctx4} task={ctx4.value} setRefreshCount={() => setRefreshCount(a => a + 1)} refreshCount={refreshCount} />
    </>
  }
  // extend task

  Operations.addSettings(new EntityOperationSettings(CustomerOperation.DeleteWithAlternative, {
    commonOnClick: async oc => {
      var alternaive = await Finder.find({
        queryName: CustomerEntity,
        includeDefaultFilters: false,
        filterOptions: [
          { token: CustomerEntity.token(a => a.internalName), operation: "Contains", value: (await oc.getEntity()).internalName, pinned: { splitValue: true, active: "WhenHasValue" } },
          { token: CustomerEntity.token(a => a.entity), value: oc.getLite(), operation: "DistinctTo", frozen: true },
        ]
      });
      if (alternaive != null)
        await oc.defaultClick(alternaive);
    }
  }));


  Operations.addSettings(new EntityOperationSettings(OrderPositionOperation.Close, {
    hideOnCanExecute: true,
    color: "warning",
  }));

  Operations.addSettings(new EntityOperationSettings(OrderPositionOperation.Reactivate, {
    hideOnCanExecute: true,
    color: "warning",
  }));

  Operations.addSettings(new EntityOperationSettings(OrderOperation.Save, {
    onClick: eoc =>
      Operations.API.executeEntity(eoc.entity.avoidBookingOverLimit ? eoc.entity : { ...eoc.entity, maxCost: undefined! }, eoc.operationInfo.key)
        .then(eoc.onExecuteSuccess ?? (pack => {
          eoc.frame.onReload(pack);
          Operations.notifySuccess();
        }))
        .catch(ifError(ValidationError, e => eoc.frame.setError(e.modelState, "entity"))),
    contextual: {
      onClick: coc => coc.defaultClick()
    },
    contextualFromMany: {
      onClick: coc => coc.defaultClick()
    }
  }));

  Operations.addSettings(new EntityOperationSettings(OrderOperation.Close, {
    hideOnCanExecute: true,
    color: "warning",
    confirmMessage: eoc => OrderMessage.ThisWill0AllTheOrderPositionsFromThisOrderContinue.niceToString(Operations.getOperationInfo(OrderPositionOperation.Close, OrderPositionEntity).niceName),
  }));

  Operations.addSettings(new EntityOperationSettings(OrderOperation.Activate, {
    hideOnCanExecute: true,
    color: "warning",
  }));

  Operations.addSettings(new EntityOperationSettings(OrderOperation.Reactivate, {
    hideOnCanExecute: true,
    color: "warning",
    confirmMessage: eoc => OrderMessage.ThisWill0AllTheOrderPositionsFromThisOrderContinue.niceToString(Operations.getOperationInfo(OrderPositionOperation.Reactivate, OrderPositionEntity).niceName),
  }));

  Operations.addSettings(new EntityOperationSettings(OrderOperation.BackToDraft, {
    hideOnCanExecute: true,
    color: "warning",
  }));

  Constructor.registerConstructor(ResourceLedgerEntity, async props => {
    var billingDocument = props?.billingDocument ?? await Finder.find({
      queryName: BillingDocumentEntity,
      filterOptions: [{ token: BillingDocumentEntity.token(a => a.state), value: BillingDocumentState.value("Draft") }]
    });
    if (billingDocument == null)
      return undefined;

    var user = await Finder.find(UserEntity);

    return await Operations.API.constructFromLite(billingDocument!, ResourceLedgerOperation.CreateResourceLedgerFromBillingDocument, user);
  });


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

      var index = sc?.state.resultTable?.columns.indexOf("Entity.Duration.Sum");
      if (index == -1)
        index = sc?.state.resultTable?.columns.indexOf("Duration.Sum");

      return new Finder.CellFormatter((cell: number, ctx) => {

        var worked = index != null && index != -1 ? ctx.row.columns[index] : undefined;

        return cell == undefined ? "" :
          cell == 0 ? <span className="try-no-wrap text-muted">{numberFormat.format(cell) + "\u00a0" + qt.unit}</span> :

            <span className={classes("try-no-wrap", worked != undefined && worked != cell ? "text-warning" : undefined)} >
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
            startsWithToken(qt, "InOffice") ? { token: WorkLocationLogEntity.token(a => a.inOffice), value : true } : null
          ]
        });
      }

      return new Finder.CellFormatter((cell: number, ctx) => cell == undefined ? "" :
        cell == 0 ? <span className="try-no-wrap">{numberFormat.format(cell) + "\u00a0" + qt.unit}</span> :
          <a href="#" className="try-no-wrap"onClick={e => handleOnClick(e, ctx)}>{numberFormat.format(cell) + "\u00a0" + qt.unit}</a>, false, "numeric-cell");
    }
  });


  Finder.addSettings({
    queryName: OrderEntity,
    formatters: {
      "BudgetOverview": new Finder.CellFormatter((a: OrderBudgetModel, ctx) => (ctx && a?.maxCost != null && a?.billedCost != null && a?.consumedCost != null) ? <StackedProgressBar key = { ctx.row.entity?.id }
        maxValue={a.maxCost}
        maxTitle={`${OrderEntity.nicePropertyName(o => o.maxCost)} : ${a.maxCost} €`}
        values={[
          {
            color: "#6BB700",
            forgroundValue: a.billedCost,
            forgroundTitle: `${OrderMessage.BilledCost.niceToString()} : ${a.billedCost} €`,
            backgroundValue: a.consumedCost,
            backgroundTitle: `${OrderMessage.ConsumedCost.niceToString()} : ${a.consumedCost} €`,
          },
        ]}
      /> : undefined, false)
    },
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: "Entity.Id", operation: "EqualTo" },
          { token: "Entity.ToString", operation: "Contains" },
        ]
      },
      {
        pinned: { active: "WhenHasValue", column: 1 },
        token: OrderEntity.token(a => a.customer),
      },
      {
        pinned: { label: TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
        token: OrderEntity.token(a => a.state),
        value: OrderState.value("Active"),
      }
    ]
  });

  Finder.addSettings({
    queryName: OrderPositionEntity,
    formatters: {
      "BudgetOverview": new Finder.CellFormatter((a: OrderPositionBudgetModel, ctx) => a && ctx && <StackedProgressBar key={ctx.row.entity?.id}
        maxValue={a.totalMaxTime}
        maxTitle={`${OrderPositionEntity.nicePropertyName(op => op.totalMaxTime)} : ${a.totalMaxTime} hrs`}
        values={[
          {
            color: "#A66CFF",
            forgroundValue: a.externalBilledTime,
            forgroundTitle: `${OrderMessage.ExternalBilledTime.niceToString()} : ${a.externalBilledTime} hrs`,
            backgroundValue: a.externalConsumedTime,
            backgroundTitle: `${OrderMessage.ExternalConsumedTime.niceToString()} : ${a.externalConsumedTime} hrs`,
          },
          {
            color: "#2780e3",
            forgroundValue: a.internalBilledTime,
            forgroundTitle: `${OrderMessage.InternalBilledTime.niceToString()} : ${a.internalBilledTime} hrs`,
            backgroundValue: a.internalConsumedTime,
            backgroundTitle: `${OrderMessage.InternalConsumedTime.niceToString()} : ${a.internalConsumedTime} hrs`,
          }
        ]}
      />, false)
    },
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: "Entity.Id", operation: "EqualTo" },
          { token: "Entity.ToString", operation: "Contains" },
        ]
      },
      {
        pinned: { active: "WhenHasValue", column: 1 },
        token: OrderPositionEntity.token(a => a.order.entity!.customer),
      },
      {
        pinned: { active: "WhenHasValue", column: 2 },
        token: OrderPositionEntity.token(a => a.order),
      },
      {
        pinned: { label: TaskMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 3 },
        token: OrderPositionEntity.token(a => a.state),
        value: OrderPositionState.value("Active"),
      }
    ]
  });

  Finder.addSettings({
    queryName: BillingRuleEntity,
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
        filters: [
          { token: "Entity.Id", operation: "EqualTo" },
          { token: BillingRuleEntity.token(a => a.entity.ifTask).getToString(), operation: "Contains" },
          { token: BillingRuleEntity.token(a => a.entity.ifLabels).any().getToString(), operation: "Contains" },
          { token: BillingRuleEntity.token(a => a.entity.ifUserGroup).getToString(), operation: "Contains" },
          { token: BillingRuleEntity.token(a => a.entity.thenOrderPosition).getToString(), operation: "Contains" },
        ]
      },
    ],
    defaultOrders: [
      { token: BillingRuleEntity.token(a => a.billingScript), orderType: "Ascending" },
      { token: BillingRuleEntity.token(a => a.order), orderType: "Ascending" },
    ]
  });


  QuickLinks.registerQuickLink(BillingDocumentEntity, ctx => 
    new QuickLinks.QuickLinkAction("combinePDFs", () => BillingDocumentMessage.GenerateAndCombinePDFs.niceToString(),
      e => {
        API.combinedPDFs(ctx.lites)
          .then(() => ctx.contextualContext?.markRows({}))
      }, { icon: "file-pdf", iconColor: "#7D3C98" }),
    { allowsMultiple: true });

  Operations.addSettings(new ContextualOperationSettings(BillingDocumentOperation.CreateBillingDocument, {
    isVisible: coc => coc.context.queryDescription.queryKey == WorkLogEntity.typeName,
    icon: "file-invoice-dollar",
    onClick: coc => {
      var creationDate = DateTime.local().toISO();
      return Operations.API.constructFromMany(coc.context.lites, coc.operationInfo.key, creationDate)
        .then((pack => {
          Operations.notifySuccess();
          if (pack)
            return Navigator.createNavigateOrTab(pack, coc.event!)
              .then(() => coc.context.markRows({}));
          else
            Finder.explore({
              queryName: BillingDocumentEntity,
              filterOptions: [
                { token: BillingDocumentEntity.token(a => a.entity.creationDate), value: creationDate }
              ]
            })
              .then(() => coc.context.markRows({}));
        }));
    }
  }));

  Operations.addSettings(new ContextualOperationSettings(DelimitationDocumentOperation.CreateDelimitaionDocument, {
    isVisible: coc => coc.context.queryDescription.queryKey == BillingQuery.BillableWorkLogDelimitation.name,
    icon: "file-invoice",
    onClick: coc => {
      var creationDate = DateTime.local().toISO();
      return Operations.API.constructFromMany(coc.context.lites, coc.operationInfo.key, creationDate)
        .then((pack => {
          Operations.notifySuccess();
          if (pack)
            return Navigator.createNavigateOrTab(pack, coc.event!)
              .then(() => coc.context.markRows({}));
          else
            Finder.explore({
              queryName: DelimitationDocumentEntity,
              filterOptions: [
                { token: DelimitationDocumentEntity.token(a => a.entity.generatedOn), value: creationDate }
              ]
            })
              .then(() => coc.context.markRows({}));
        }));
    }
  }));


  function askRemarks() {
    return ValueLineModal.show({ type: { name: "string" }, valueLineType: "TextArea", message: "Any special remarks?", title: "Email Remarks", initialValue: "" }) as Promise<string | null>;
  }

  Operations.addSettings(
    new EntityOperationSettings(BillingDocumentOperation.Generate, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "gear"
    }),
    new EntityOperationSettings(BillingDocumentOperation.Rollback, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "arrow-rotate-left"
    }),
    new EntityOperationSettings(BillingDocumentOperation.RequestSignature, {
      hideOnCanExecute: true,
      color: "info",
      icon: "paper-plane",
      commonOnClick: eoc => askRemarks().then(r => r == null ? undefined : eoc.defaultClick(r)),
      contextualFromMany: { onClick: coc => askRemarks().then(r => r == null ? undefined : coc.defaultClick(r)) },
    }),
    new EntityOperationSettings(BillingDocumentOperation.Sign, {
      hideOnCanExecute: true,
      color: "info",
      icon: "user-check",
    }),
    new EntityOperationSettings(BillingDocumentOperation.SendToAccounting, {
      hideOnCanExecute: true,
      color: "success",
      icon: "comment-dollar"
    }),
    new EntityOperationSettings(DelimitationDocumentOperation.Generate, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "gear"
    }),
    new EntityOperationSettings(DelimitationDocumentOperation.Send, {
      hideOnCanExecute: true,
      color: "success",
      icon: "comment-dollar"
    }),
    new EntityOperationSettings(DelimitationDocumentOperation.Rollback, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "arrow-rotate-left"
    }),

    new EntityOperationSettings(ResourceLedgerOperation.Send, {
      isVisible: a=>false
    }),

    new EntityOperationSettings(ResourceLedgerOperation.Rollback, {
      isVisible: a => false
    }),

    new EntityOperationSettings(ResourceLedgerOperation.MoveHours, {
      hideOnCanExecute: true,
      onClick: eoc => Navigator.view(ResourceLedgerMoveHourModel.New({ sourceResourceLedger: eoc.entity }), { modalSize: "md" })
        .then(model => {
          if (!model)
            return undefined;

          return Operations.API.executeEntity(eoc.entity, ResourceLedgerOperation.MoveHours, model)
            .then((pack => {

              if (pack.entity.totalHours == 0) {
                return Operations.API.deleteEntity(pack.entity, ResourceLedgerOperation.Delete)
                  .then(() => {
                    eoc.frame.onClose();
                    Operations.notifySuccess();
                  });
              } else {

                eoc.frame.onReload(pack);

                Operations.notifySuccess();
              }
            }));
        }),
      contextual: {
        onClick: coc =>

          Navigator.API.fetch(coc.context.lites[0])
        .then(entity => 
          Navigator.view(ResourceLedgerMoveHourModel.New({ sourceResourceLedger: entity}), { modalSize: "md" })
          .then(model => {
            if (!model)
              return undefined;

            return Operations.API.executeEntity(entity, ResourceLedgerOperation.MoveHours, model)
              .then((pack => {

                if (pack.entity.totalHours == 0) {
                  return Operations.API.deleteEntity(pack.entity, ResourceLedgerOperation.Delete)
                    .then(() => {

                      coc.context.markRows({});
                      Operations.notifySuccess();
                    });
                } else {

                  coc.context.markRows({});
                  Operations.notifySuccess();
                }
              }));
          })
          ),
      },
      color: "warning",
      icon: "copy"
    }),
  );

  //Query - Column
  //PropertyRoute
  //Rules
  Finder.registerPropertyFormatter(WordTemplateEntity.tryMixinPropertyRoute(OrderTemplateMixin, ot => ot.accountingKeyword),
    new Finder.CellFormatter((a, ctx, token) => {
      if (a == null)
        return a;

      var colorToken = token.fullKey.before("AccountingKeyword") + "ColorForBilling";

      var index = ctx.columns.indexOf(colorToken);

      if (index == -1)
        return a;

      return <div style={{
        backgroundColor: ctx.row.columns[index],
        margin: "-10px",
        padding: "4px 8px",
      }}>{a}</div >;

    }, false)); 
}

export function findProjectOrderPosition(project: Lite<ProjectEntity>): Promise<Lite<OrderPositionEntity> | undefined> {
  return Finder.find<OrderPositionEntity>({
    queryName: OrderPositionEntity,
    filterOptions: [
      { token: OrderPositionEntity.token(o => o.entity.projects).any(), value: project, pinned: { active: "WhenHasValue" } },
      {
        token: OrderPositionEntity.token(o => o.state), value: OrderPositionState.value("Active"),
      },
    ]
  });
}

export async function findOrderPositionForLites(entities: Lite<WorkLogEntity>[]): Promise<Lite<OrderPositionEntity> | undefined> {
  const tables = await Promise.all(entities.groupsOf(100).map(a => Finder.getResultTable({
    queryName: WorkLogEntity,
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

  return findProjectOrderPosition(project);
}


function startsWithToken(t: QueryToken, tokenStart: string) {
  return t.fullKey == tokenStart || t.fullKey.startsWith(tokenStart + ".");
}

export interface OrderPositionInfoResponse {
  behaviour: BillableBehaviour;
  orderPositions: OrderPositionInfoElement [];
}

export interface OrderPositionInfoElement  {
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
  user?: Lite<UserEntity>
}


export module API {
  export function orderPositionInfo(request: OrderPositionInfoRequest): Promise<OrderPositionInfoResponse> {
    return ajaxPost({ url: "/api/orderPositionInfo" }, request);
  }

  export function billableDay(request: BillableDayRequestModel): Promise<Array<BillableWorkLogDTO>> {
    return ajaxPost({ url: "/api/billableDay" }, request);
  }

  export function combinedPDFs(request: Array<Lite<BillingDocumentEntity>>): Promise<void> {
    return ajaxPostRaw({ url: "/api/combineBillingDocument" }, request)
      .then(response => saveFile(response));
  }
}

export interface BillableWorkLogDTO {
  workLog: WorkLogEntity;
  task?: Lite<TaskEntity>;
  order: Lite<OrderEntity>;
  customer: CustomerEntity;
  orderPositionType?: OrderPositionType;
}


