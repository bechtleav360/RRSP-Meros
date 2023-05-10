import * as React from 'react'
import { OrderEntity, OrderPositionEntity, OrderMessage, BillingRuleEntity, ExternalBillableConceptEntity, BillingScriptEntity } from '../Agile360.Billing'
import { ValueLine, EntityLine, EntityStrip, TypeContext, EntityBaseController } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '@framework/Search';
import { EntityControlMessage, newMListElement, toLite } from '@framework/Signum.Entities';
import * as Navigator from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { ProjectEntity, WorkLogEntity } from '../../Working/Agile360.Working';
import { useInDB } from '@framework/Finder';
import { roundTwoDecimals } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import { Modal } from 'react-bootstrap';
import { IModalProps, openModal } from '@framework/Modals';
import StackedProgressBar from '../../ProMT/Templates/StackedProgressBar';
import * as Finder from '@framework/Finder'

export default function OrderPosition(p: { ctx: TypeContext<OrderPositionEntity> }) {
  const ctx = p.ctx;
  const ctx4 = ctx.subCtx({ labelColumns: 4 });

  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic", readonlyAsPlainText: false });
  const forceUpdate = useForceUpdate();

  const [refreshKey, setRefreshKey] = React.useState<number>(0);

  function recalculateTotalPrice() {
    var op = ctx.value;
    op.totalPrice = op.pricePerHour == null || op.totalMaxTime == null ? null : roundTwoDecimals(op.totalMaxTime * op.pricePerHour);
    forceUpdate();
  }

  var customer = useInDB(ctx.value.order, OrderEntity.token(o => o.entity.customer));
  var externalConsumed = useInDB(ctx.value, OrderPositionEntity.token(op => op.entity).expression<number>("ExternalConsumedTime"), [refreshKey], { avoidReset: true });
  var externalBilled = useInDB(ctx.value, OrderPositionEntity.token(op => op.entity).expression<number>("ExternalBilledTime"), [refreshKey], { avoidReset: true });
  var internalConsumed = useInDB(ctx.value, OrderPositionEntity.token(op => op.entity).expression<number>("InternalConsumedTime"), [refreshKey], { avoidReset: true });
  var internalBilled = useInDB(ctx.value, OrderPositionEntity.token(op => op.entity).expression<number>("InternalBilledTime"), [refreshKey], { avoidReset: true });  

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx4.subCtx(b => b.order)} readOnly={!ctx.value.isNew} onChange={() => forceUpdate()} />
          <EntityStrip ctx={ctx4.subCtx(b => b.projects)} vertical onChange={() => forceUpdate()} />
          <ValueLine ctx={ctx4.subCtx(b => b.role)} />
          <ValueLine ctx={ctx4.subCtx(b => b.orderReference)} />
        </div>
        
          <div className="col-sm-6">
            <ValueLine ctx={ctx4.subCtx(b => b.creationDate)} readOnly />
            <ValueLine ctx={ctx4.subCtx(b => b.state)} readOnly />
            <ValueLine ctx={ctx4.subCtx(op => op.type)} onChange={forceUpdate} />
          {!ctx.value.isNew && <SearchValueLine ctx={ctx4}
            findOptions={{
              queryName: BillingRuleEntity,
              filterOptions: [
                { token: BillingRuleEntity.token(a => a.thenOrderPosition), value: ctx.value }
              ],
              columnOptionsMode: "ReplaceAll",
              columnOptions: [
                { token: BillingRuleEntity.token(a => a.order) },
                { token: BillingRuleEntity.token(a => a.entity.ifLabels).separatedByNewLine() },
                { token: BillingRuleEntity.token(a => a.ifTask) },
                { token: BillingRuleEntity.token(a => a.ifUserGroup) },
                { token: BillingRuleEntity.token(a => a.billingScript!.entity?.project) },
              ]
            }} create onCreate={() =>
              SelectorModal.chooseLite(ProjectEntity, ctx4.value.projects.map(p => p.element))
                .then(proj => Finder.fetchEntities({
                  queryName: BillingScriptEntity,
                  filterOptions: [{ token: BillingScriptEntity.token(a => a.project), value: proj }],
                })).then(billingScript => {
                  if (billingScript.length == 0)
                    return Promise.resolve(null);
                  billingScript[0].billingRules.insertAt(0, newMListElement(BillingRuleEntity.New({
                    billingScript: toLite(billingScript[0]),
                    thenBehaviour: 'Workable',
                    thenOrderPosition: toLite(ctx.value)
                  })));
                  return Navigator.view(billingScript[0]);
                })} />}

            <EntityLine ctx={ctx4.subCtx(b => b.successor)}
              findOptions={{
                queryName: OrderPositionEntity,
                filterOptions: [
                  { token: OrderPositionEntity.token(a => a.entity.order!.entity!.customer), value: customer },
                  {
                    token: OrderPositionEntity.token(a => a.entity),
                    operation: "DistinctTo",
                    value: ctx.value,
                  }]
              }} />
          {!ctx.value.isNew && <SearchValueLine ctx={ctx4}
            findOptions={{
              queryName: OrderPositionEntity,
              filterOptions: [
                { token: OrderPositionEntity.token(a => a.entity.successor), value: ctx.value },
              ]
            }} />}
          </div>        
      </div>

      <ValueLine ctx={ctxBasic.subCtx(b => b.remarks)} />     

      {externalConsumed != undefined && externalBilled != undefined && internalConsumed != undefined && internalBilled != undefined &&
        <StackedProgressBar className="my-3"
          maxValue={ctx.value.totalMaxTime}
          maxTitle={`${OrderPositionEntity.nicePropertyName(op => op.totalMaxTime)} : ${ctx.value.totalMaxTime} hrs`}
          values={[
            {
              color: "#A66CFF",
              forgroundValue: externalBilled,
              forgroundTitle: `${OrderMessage.ExternalBilledTime.niceToString()} : ${externalBilled} hrs`,
              forgroundOnClick: () => Finder.explore({
                queryName: ExternalBillableConceptEntity,
                filterOptions: [
                  { token: ExternalBillableConceptEntity.token(a => a.orderPosition), operation: 'EqualTo', value: ctx.value, frozen: true },
                  { token: ExternalBillableConceptEntity.token(a => a.billedOn), operation: 'DistinctTo', value: null, frozen: true },
                ],
                columnOptionsMode: 'ReplaceOrAdd',
                columnOptions: [
                  {
                    token: ExternalBillableConceptEntity.token(a => a.totalHours),
                    summaryToken: ExternalBillableConceptEntity.token(a => a.totalHours).sum()
                  },
                ]

              }),
              backgroundValue: externalConsumed,
              backgroundTitle: `${OrderMessage.ExternalConsumedTime.niceToString()} : ${externalConsumed} hrs`,
              backgroundOnClick: () => Finder.explore({
                queryName: ExternalBillableConceptEntity,
                filterOptions: [
                  { token: ExternalBillableConceptEntity.token(a => a.orderPosition), operation: 'EqualTo', value: ctx.value, frozen: true },
                ],
                columnOptionsMode: 'ReplaceOrAdd',
                columnOptions: [
                  {
                    token: ExternalBillableConceptEntity.token(a => a.totalHours),
                    summaryToken: ExternalBillableConceptEntity.token(a => a.totalHours).sum()
                  },
                ]
              }),
            },
            {
              color: "#2780e3",
              forgroundValue: internalBilled,
              forgroundTitle: `${OrderMessage.InternalBilledTime.niceToString()} : ${internalBilled} hrs`,
              forgroundOnClick: () => Finder.explore({
                queryName: WorkLogEntity,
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
              }),
              backgroundValue: internalConsumed,
              backgroundTitle: `${OrderMessage.InternalConsumedTime.niceToString()} : ${internalConsumed} hrs`,
              backgroundOnClick: () => Finder.explore({
                queryName: WorkLogEntity,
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
              }),
            }
          ]}
        />}

      <div className="row bg-light">
        <div className="col-sm-4">
          <ValueLine ctx={ctxBasic.subCtx(b => b.totalMaxTime)} onChange={recalculateTotalPrice}
            helpText={<ValueLine ctx={ctxBasic.subCtx(b => b.avoidBookingOverLimit)} inlineCheckbox />} />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctxBasic.subCtx(b => b.pricePerHour)} onChange={recalculateTotalPrice} />
        </div>
        {ctx.value.pricePerHour != null &&
          <div className="col-sm-4">
            <ValueLine ctx={ctxBasic.subCtx(b => b.totalPrice)} readOnly />
          </div>
        }
      </div>

      {!ctx.value.isNew &&
        <div className="row bg-light" style={{ opacity: ctx.value.modified ? 0.4 : undefined }}>
          <div className="col-sm-4">
            <SearchValueLine
              ctx={ctxBasic}
              deps={[ctx.value.ticks, refreshKey]}
              customClass={val => val == undefined || ctx.value.totalMaxTime == undefined ? undefined : val > ctx.value.totalMaxTime ? "text-danger" : "text-success"}
              valueToken={OrderPositionEntity.token(a => a.entity).expression<number>("ConsumedTime")}
              extraButtons={sc => externalConsumed != undefined && <ShowBillableItems
                ctx={ctxBasic}
                isTime={true}
                billed={false}
                caption={OrderMessage.ConsumedTime.niceToString()}
                hasExternalBillableConcepts={externalConsumed != null && externalConsumed > 0}
                onRefresh={() => setRefreshKey(a => a + 1)} />}
              customStyle={{ fontWeight: "bold" }}
            />

            <SearchValueLine
              ctx={ctxBasic}
              deps={[ctx.value.ticks, refreshKey]}
              valueToken={OrderPositionEntity.token(a => a.entity).expression<number>("BilledTime")}
              extraButtons={sc => externalConsumed != undefined && <ShowBillableItems
                ctx={ctxBasic}
                isTime={true}
                billed={true}
                caption={OrderMessage.BilledTime.niceToString()}
                hasExternalBillableConcepts={externalConsumed != null && externalConsumed > 0}
                onRefresh={() => setRefreshKey(a => a + 1)} />}
              customStyle={{ fontWeight: "bold" }}
            />            

            <SearchValueLine
              ctx={ctxBasic}
              deps={[ctx.value.ticks, refreshKey]}
              valueToken={WorkLogEntity.token(a => a.entity).expression<number>("RemainingTime")}
              customStyle={{ fontWeight: "bold" }}
            />
          </div>
          <div className="col-sm-4">
            <SearchValueLine
              ctx={ctxBasic}
              deps={[ctx.value.ticks, refreshKey]}
              valueToken={WorkLogEntity.token(a => a.entity).expression<number>("ConsumedPercentage")}
              customStyle={{ fontWeight: "bold" }}
            />
          </div>
          {ctx.value.pricePerHour != null && <div className="col-sm-4">

            <SearchValueLine
              ctx={ctxBasic}
              deps={[ctx.value.ticks, refreshKey]}
              valueToken={OrderPositionEntity.token(a => a.entity).expression<number>("ConsumedCost")}
              extraButtons={sc => externalConsumed != undefined && <ShowBillableItems
                ctx={ctxBasic}
                isTime={false}
                billed={false}
                caption={OrderMessage.ConsumedCost.niceToString()}
                hasExternalBillableConcepts={externalConsumed != null && externalConsumed > 0}
                onRefresh={() => setRefreshKey(a => a + 1)} />
              }
              customStyle={{ fontWeight: "bold" }}
            />
            
            <SearchValueLine
              ctx={ctxBasic}
              deps={[ctx.value.ticks, refreshKey]}
              valueToken={OrderPositionEntity.token(a => a.entity).expression<number>("BilledCost")}
              extraButtons={sc => externalConsumed != undefined && <ShowBillableItems
                ctx={ctxBasic}
                isTime={false}
                billed={true}
                caption={OrderMessage.BilledCost.niceToString()}
                hasExternalBillableConcepts={externalConsumed != null && externalConsumed > 0}
                onRefresh={() => setRefreshKey(a => a + 1)} />}
              customStyle={{ fontWeight: "bold" }}
            />
            
            <SearchValueLine
              ctx={ctxBasic}
              deps={[ctx.value.ticks, refreshKey]}
              valueToken={OrderPositionEntity.token(a => a.entity).expression<number>("RemainingCost")}
              customStyle={{ fontWeight: "bold" }}
            />
          </div>
          }
        </div>
      }

      {!ctx.value.isNew &&
        <div className="mt-4">
          <h3>{WorkLogEntity.nicePluralName()}</h3>
          <SearchControl
            onSearch={(fo, dataChanged) => dataChanged && setRefreshKey(a => a + 1)}
            onNavigated={() => setRefreshKey(a => a + 1)}
            deps={[ctx.value.ticks, refreshKey]}
            findOptions={{
              queryName: WorkLogEntity,
              filterOptions: [{ token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), value: ctx.value }]
            }}
          />
        </div>
      }
      {!ctx.value.isNew &&
        <div className="mt-4">
          <h3>{ExternalBillableConceptEntity.nicePluralName()}</h3>
          <SearchControl
            onSearch={(fo, dataChanged) => dataChanged && setRefreshKey(a => a + 1)}
            onNavigated={() => setRefreshKey(a => a + 1)}
            deps={[ctx.value.ticks, refreshKey]}
            findOptions={{
              queryName: ExternalBillableConceptEntity,
              filterOptions: [{ token: ExternalBillableConceptEntity.token(a => a.orderPosition), value: ctx.value }]
            }}
          />
        </div>
      }
    </div>
  );
}

interface ShowBillableItemsProps{
  ctx: TypeContext<OrderPositionEntity> | TypeContext<OrderEntity>;
  isTime: boolean;
  billed: boolean,
  caption: string,
  onRefresh?: () => void,
  hasExternalBillableConcepts: boolean;
}

export function ShowBillableItems(p: ShowBillableItemsProps) {
  var isOrder = p.ctx.value.Type == "Order";

  return (
    <a href="#" className="sf-line-button sf-find btn input-group-text"
      onClick={e => {
        e.preventDefault();

        if (p.hasExternalBillableConcepts)
          BillableModal.show(p).then(() => p.onRefresh?.());
        else
          Finder.explore({
            queryName: WorkLogEntity,
              filterOptions: [
                isOrder ? { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition.entity!.order), value: p.ctx.value } : { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), value: p.ctx.value },
                p.billed ? { token: WorkLogEntity.token(a => a.entity.billable?.document), operation: 'DistinctTo', value: null } : undefined
            ],
            columnOptionsMode: "ReplaceOrAdd",
            columnOptions: [{
              token: p.isTime ? WorkLogEntity.token(a => a.duration) : WorkLogEntity.token(a => a.entity).expression("Cost"),
              summaryToken: p.isTime ? WorkLogEntity.token(a => a.duration).sum() : WorkLogEntity.token(a => a.entity).expression("Cost").sum()
            }]
          }).then(() => p.onRefresh?.());
      }}
      title={EntityControlMessage.Find.niceToString()}>{EntityBaseController.getFindIcon()}
    </a>
  )
}

interface BillableModalProps extends IModalProps<undefined> {
  ctx: TypeContext<OrderPositionEntity> | TypeContext<OrderEntity>;
  isTime: boolean;
  billed: boolean,
  caption: string,
}

function BillableModal(p: BillableModalProps) {
  const [refreshKey, setRefreshKey] = React.useState<number>(0);
  const [show, setShow] = React.useState(true);
  var ctx = p.ctx;
  var isOrder = p.ctx.value.Type == "Order";

  function handleOnExited() {
    p.onExited!(undefined);
  }

  function handleCloseClicked() {
    setShow(false);
  }
  
  return (<Modal onHide={handleCloseClicked} show={show} className="message-modal" size="sm" onExited={handleOnExited}>
    <div className="modal-header">
      <h5 className="modal-title">{p.caption}</h5>
      <button type="button" className="btn-close" data-dismiss="modal" aria-label="Close" onClick={handleCloseClicked} />
    </div>
    <div className="modal-body">
      <div>
        <SearchValueLine
          label={WorkLogEntity.nicePluralName()}
          ctx={ctx}
          onExplored={() => {
            setRefreshKey(a => a + 1);
          }}
          deps={[refreshKey]}
          findOptions={{
            queryName: WorkLogEntity,
            filterOptions: [
              isOrder ? { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition.entity!.order), value: ctx.value } : { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition), value: ctx.value },
              p.billed ? { token: WorkLogEntity.token(a => a.entity.billable?.document), operation: 'DistinctTo', value: null} : undefined
            ]
          }}
          valueToken={p.isTime ? WorkLogEntity.token(a => a.duration).sum() : WorkLogEntity.token(a => a.entity).expression("Cost").sum()}
          customStyle={{ fontWeight: "bold" }}
        />

        <SearchValueLine
          label={ExternalBillableConceptEntity.nicePluralName()}
          ctx={ctx}
          onExplored={() => {
            setRefreshKey(a => a + 1);
          }}
          deps={[refreshKey]}
          findOptions={{
            queryName: ExternalBillableConceptEntity,
            filterOptions: [
              isOrder ? { token: ExternalBillableConceptEntity.token(a => a.orderPosition.entity!.order), value: ctx.value } : { token: ExternalBillableConceptEntity.token(a => a.orderPosition), value: ctx.value },
              p.billed ? { token: ExternalBillableConceptEntity.token(a => a.entity.billedOn), operation: 'DistinctTo', value: null} : undefined
            ]
          }}
          valueToken={p.isTime ? ExternalBillableConceptEntity.token(a => a.totalHours).sum() :
            ExternalBillableConceptEntity.token(e => e.entity).expression("TotalPrice").sum()}
          customStyle={{ fontWeight: "bold" }}
        />
      </div>
    </div>
  </Modal>
  );
}

BillableModal.show = (p: BillableModalProps): Promise<undefined> => {
  return openModal<undefined>(<BillableModal ctx={p.ctx} isTime={p.isTime} billed={p.billed} caption={p.caption} />);
};
