import * as React from 'react'
import { OrderEntity, OrderPositionEntity, OrderMessage, OrderTimeCategoryEntity, BillingDocumentEntity, BillingDocumentFileEntity } from '../Agile360.Billing'
import { ValueLine, EntityLine, EntityCombo, TypeContext, EntityTable } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { useForceUpdate } from '@framework/Hooks';
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { ShowBillableItems } from './OrderPosition';
import StackedProgressBar from '../../ProMT/Templates/StackedProgressBar';
import { useInDBMany } from '@framework/Finder';
import { JavascriptMessage } from '@framework/Signum.Entities';
import { WorkLogEntity } from '../../Working/Agile360.Working';
import { MultiFileLine } from '@extensions/Signum.Files/Files';

export default function Order(p: { ctx: TypeContext<OrderEntity> }) {
  const ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Closed" });
  const ctx4 = ctx.subCtx({ labelColumns: 4 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();
  const [refreshKey, setRefreshKey] = React.useState<number>(0);

  var budget = useInDBMany(ctx.value, {
    consumedCost: OrderEntity.token(op => op.entity).expression<number>("ConsumedCost"),
    billedCost: OrderEntity.token(op => op.entity).expression<number>("BilledCost"),
    remainingCost: OrderEntity.token(op => op.entity).expression<number>("RemainingCost"),
    maxCost: OrderEntity.token(op => op.entity).expression<number>("CalculatedMaxCost"),
    hasExternal: OrderEntity.token(op => op.entity).expression<boolean>("HasExternal"),
  }, [refreshKey]);

  React.useEffect(() => {
    if (!ctx.value.avoidBookingOverLimit && budget && budget.maxCost != ctx.value.maxCost) {
      ctx.value.maxCost = budget.maxCost;
      forceUpdate();
    }
  }, [budget?.maxCost]);

  return (
    <div>
      <Tabs id="appTabs">
        <Tab eventKey="order" title={OrderEntity.niceName()}>

          <div className="row">
            <div className="col-sm-6">
              <EntityLine ctx={ctx4.subCtx(b => b.customer)} />
              <ValueLine ctx={ctx4.subCtx(b => b.navisionOrderNumber)} />
              <ValueLine ctx={ctx4.subCtx(b => b.orderDesignation)} />
              <MultiFileLine ctx={ctx4.subCtx(o => o.attachments)} />
            </div>
            <div className="col-sm-6">
              {WordTemplateEntity.tryTypeInfo() != null && <EntityCombo ctx={ctx4.subCtx(b => b.wordTemplate)} view findOptions={{
                queryName: WordTemplateEntity,
                filterOptions: [{ token: WordTemplateEntity.token(a => a.query.key), value: BillingDocumentFileEntity.typeName }]
              }} />}
              {!ctx4.value.isNew && <div>
                <ValueLine ctx={ctx4.subCtx(b => b.creationDate)} labelColumns={4} readOnly />
                <ValueLine ctx={ctx4.subCtx(b => b.state)} readOnly />
                <EntityLine ctx={ctx4.subCtx(b => b.signatureEmailReceiver)} />
                <EntityLine ctx={ctx4.subCtx(b => b.overrideAccountingEmailReceiver)} helpText="If null, ApplicationConfiguration.DefaultAccountingReceiver will be used" />
              </div>
              }
            </div>
          </div>

          {!ctx.value.isNew &&
            <div>
              <h3>{OrderPositionEntity.nicePluralName()}</h3>
              <SearchControl deps={[ctx.frame!.refreshCount]} findOptions={{
                queryName: OrderPositionEntity,
                filterOptions: [{ token: OrderPositionEntity.token(a => a.order), value: ctx.value }]
              }} onSearch={(fo, dataChanged) => dataChanged && setRefreshKey(a => a + 1)} />

              <StackedProgressBar className="my-3"
                maxValue={ctx.value.maxCost}
                maxTitle={!budget ? JavascriptMessage.loading.niceToString() : `${OrderEntity.nicePropertyName(o => o.maxCost)} : ${ctx.value.maxCost} €`}
                values={[
                  {
                    color: "#6BB700",
                    forgroundValue: budget?.billedCost ?? 0,
                    forgroundTitle: !budget ? undefined : `${OrderMessage.BilledCost.niceToString()} : ${budget.billedCost} €`,
                    backgroundValue: budget?.consumedCost ?? 0,
                    backgroundTitle: !budget ? undefined : `${OrderMessage.ConsumedCost.niceToString()} : ${budget.consumedCost} €`,
                  },
                ]}
              />

              <div className="row">
                <div className="col-sm-4">
                  <ValueLine ctx={ctxBasic.subCtx(b => b.maxCost)} readOnly={!ctxBasic.value.avoidBookingOverLimit}
                    helpText={<ValueLine ctx={ctxBasic.subCtx(b => b.avoidBookingOverLimit)} inlineCheckbox onChange={forceUpdate} />} />                  
                </div>
                <div className="col-sm-4">
                  <SearchValueLine
                    ctx={ctxBasic}
                    deps={[ctx.value.ticks, refreshKey]}
                    valueToken={OrderEntity.token(a => a.entity).expression<number>("ConsumedCost")}
                    extraButtons={sc => budget != undefined && <ShowBillableItems
                      ctx={ctxBasic}
                      isTime={false}
                      billed={false}
                      hasExternalBillableConcepts={budget.hasExternal}
                      caption={OrderMessage.ConsumedCost.niceToString()} />}
                    customStyle={{ fontWeight: "bold" }}
                  />
                  <SearchValueLine
                    ctx={ctxBasic}
                    deps={[ctx.value.ticks, refreshKey]}
                    valueToken={OrderEntity.token(a => a.entity).expression<number>("BilledCost")}
                    extraButtons={sc => budget != undefined && <ShowBillableItems
                      ctx={ctxBasic}
                      isTime={false}
                      billed={true}
                      hasExternalBillableConcepts={budget.hasExternal}
                      caption={OrderMessage.BilledCost.niceToString()} />}

                    customStyle={{ fontWeight: "bold" }}
                  />
                </div>
              <div className="col-sm-4">
                <SearchValueLine
                  ctx={ctxBasic}
                    deps={[ctx.value.ticks, refreshKey]}
                    valueToken={OrderEntity.token(a => a.entity).expression<number>("RemainingCost")}
                  customStyle={{ fontWeight: "bold" }}
                />
                </div>
              </div>



            </div>
          }
          <h3>{ctx.niceName(a => a.timeCategories)}</h3>
          <EntityTable ctx={ctx.subCtx(b => b.timeCategories)} find={false} avoidFieldSet columns={EntityTable.typedColumns<OrderTimeCategoryEntity>([
            { property: a => a.isDefault },
            { property: a => a.name },
          ])} />
        </Tab>
        {ctx.value.state != "Draft" &&
          <Tab eventKey="docs" title={BillingDocumentEntity.niceName()}>
            <h3>{BillingDocumentEntity.nicePluralName()}</h3>
            <SearchControl deps={[ctx.frame!.refreshCount]} findOptions={{
              queryName: BillingDocumentEntity,
              filterOptions: [{ token: BillingDocumentEntity.token(a => a.order), value: ctx.value}]
            }} />
          </Tab>
        }
        {
          <Tab eventKey="logs" title={WorkLogEntity.niceName()}>
            <h3>{WorkLogEntity.nicePluralName()}</h3>
            <SearchControl deps={[ctx.frame!.refreshCount]} findOptions={{
              queryName: WorkLogEntity,
              filterOptions: [{ token: WorkLogEntity.token(a => a.entity.billable!.order), value: ctx.value}]
            }} />
          </Tab>
        }
      </Tabs>
    </div>
  );
}

