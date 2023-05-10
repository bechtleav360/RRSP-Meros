import * as React from 'react'
import { TypeContext, ValueLine, EntityLine, EntityCombo, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode, SearchValueLine, EntityLink } from '@framework/Search'
import { OrderPositionEntity, BillingDocumentEntity, BillingDocumentState, OrderEntity, BillingDocumentFileEntity, ResourceLedgerEntity, ResourceLedgerOperation } from '../Agile360.Billing';
import { FileLine } from '@extensions/Signum.Files/Files'
import { MultiFileLine } from '@extensions/Signum.Files/Files';
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import * as Finder from '@framework/Finder';
import * as Navigator from '@framework/Navigator';
import { toNumberFormat } from '@framework/Reflection';
import { is, toLite } from '@framework/Signum.Entities';
import ResourceLedger from './ResourceLedger';
import * as Operations from '@framework/Operations'
import { WorkLogEntity } from '../../Working/Agile360.Working';

export default function BillingDocument(p: { ctx: TypeContext<BillingDocumentEntity> }) {

  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var isGenerated = BillingDocumentState.values().indexOf(ctx.value.state) >= BillingDocumentState.values().indexOf("Generated");

  const forceUpdate = useForceUpdate();
  const [refreshCount, setRefreshCount] = React.useState(0);

  var format = toNumberFormat("0.00");

  var resourceLedgers = useAPI(() => {
    return Finder.fetchEntities({
      queryName: ResourceLedgerEntity,
      filterOptions: [
        { token: ResourceLedgerEntity.token(e => e.billingDocument), value: ctx.value },
      ],
    }).then();
  }, [ctx.value, refreshCount]);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <SearchValueLine ctx={ctx.subCtx(w => w.order)} valueToken={OrderEntity.token(a => a.customer)} />
          <EntityLine ctx={ctx.subCtx(w => w.order)} readOnly />
          {WordTemplateEntity.tryTypeInfo() != null && < SearchValueLine ctx={ctx.subCtx(w => w.order)} valueToken={OrderEntity.token(a => a.entity.wordTemplate)} />}
          <SearchValueLine ctx={ctx.subCtx(w => w.order)} valueToken={OrderEntity.token(a => a.entity.signatureEmailReceiver)} />
          <ValueLine ctx={ctx.subCtx(w => w.startTime)} readOnly={true}/>
          <ValueLine ctx={ctx.subCtx(w => w.endTime)} readOnly={true}/>
          <ValueLine ctx={ctx.subCtx(w => w.signatureDate)} readOnly={ctx.value.state != "Draft"} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(w => w.state)} readOnly />
          <ValueLine ctx={ctx.subCtx(w => w.creationDate)} readOnly />
          <ValueLine ctx={ctx.subCtx(w => w.generatedOn)} readOnly hideIfNull />
          <ValueLine ctx={ctx.subCtx(w => w.signatureRequestedOn)} readOnly hideIfNull />
          <ValueLine ctx={ctx.subCtx(w => w.signedOn)} readOnly hideIfNull />
          <ValueLine ctx={ctx.subCtx(w => w.sentToAccountingOn)} readOnly hideIfNull />

          {!ctx.value.isNew && <SearchValueLine ctx={ctx}
            deps={[refreshCount]}
            findOptions={{ queryName: WorkLogEntity, filterOptions: [{ token: WorkLogEntity.token(a => a.entity.billable!.document), value: ctx.value }] }}
          />}
        </div>
      </div>

      {isGenerated &&
        <div>
          <EntityTable ctx={ctx.subCtx(w => w.generatedFiles)} readOnly columns={EntityTable.typedColumns<BillingDocumentFileEntity>([
            { property: a => a.orderPosition },
            {
              property: a => a.user,
              template: (ectx) => {
                var resourceledger = resourceLedgers?.singleOrNull(rl => is(rl.user, ectx.value.user) && is(rl.orderPosition, ectx.value.orderPosition));
                return (<EntityLine ctx={ectx.subCtx(gf => gf.user)}
                  helpText={resourceledger && <EntityLink lite={toLite(resourceledger)} onNavigated={() => setRefreshCount(refreshCount + 1)}>
                    {`${ResourceLedgerEntity.niceName()} ${resourceledger.id} : ${format.format(resourceledger.totalHours)} Hours`}
                  </EntityLink>} />);
              },
            },
            { property: a => a.file },
          ])} />
          <MultiFileLine ctx={ctx.subCtx(w => w.signedFiles)} />
        </div>
      }

      {isGenerated &&
        <>
          <h3>{ResourceLedgerEntity.nicePluralName()}</h3>
          <SearchControl findOptions={{
            queryName: ResourceLedgerEntity,
            filterOptions: [{ token: ResourceLedgerEntity.token(a => a.billingDocument), value: ctx.value }],
            columnOptionsMode: 'ReplaceAll',
            columnOptions: [
              { token: ResourceLedgerEntity.token(rl => rl.orderPosition.entity?.order.entity?.navisionOrderNumber) },
              { token: ResourceLedgerEntity.token(rl => rl.orderPosition.entity?.order.entity?.customer.entity?.nameForBilling) },
              { token: ResourceLedgerEntity.token(rl => rl.user) },
              { token: ResourceLedgerEntity.token(rl => rl.totalHours) },
              { token: ResourceLedgerEntity.token(rl => rl.entity).expression("TotalDays") },
              { token: ResourceLedgerEntity.token(rl => rl.targetResource) },
              { token: ResourceLedgerEntity.token(rl => rl.billingDocument?.entity?.creationDate) },
              { token: ResourceLedgerEntity.token(rl => rl.orderPosition.entity?.pricePerHour) },
              { token: ResourceLedgerEntity.token(rl => rl.orderPosition.entity).expression("PricePerDay") },
              { token: ResourceLedgerEntity.token(rl => rl.entity).expression("TotalCost") },
            ],
          orderOptions: [
            { token: ResourceLedgerEntity.token(rl => rl.targetResource), orderType: "Ascending" },
            ]
          }} />
        </>
      }
    </div>
  );
}

