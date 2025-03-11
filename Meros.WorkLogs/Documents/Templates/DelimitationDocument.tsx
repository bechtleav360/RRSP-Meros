import * as React from 'react'
import { AutoLine, TypeContext } from '@framework/Lines'
import { SearchControl, SearchControlLoaded } from '@framework/Search';
import { FileLine } from '@extensions/Signum.Files/Files';
import { Button } from 'react-bootstrap';
import { Finder } from '@framework/Finder';
import { Operations } from '@framework/Operations';
import { toLite } from '@framework/Signum.Entities';
import { DelimitationDocumentEntity, DelimitationDocumentMessage, DelimitationLineEntity } from '../Meros.WorkLogs.Documents';
import { WorkLogEntity, WorkLogOperation } from '../../Meros.WorkLogs';


export default function DelimitationDocument(p: { ctx: TypeContext<DelimitationDocumentEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(w => w.month)} />
      <AutoLine ctx={ctx.subCtx(w => w.state)} readOnly />
      {ctx.value.state != 'Draft' && < AutoLine ctx={ctx.subCtx(w => w.generatedOn)} />}
      {ctx.value.state != 'Draft' && <FileLine ctx={ctx.subCtx(w => w.excelAttachment)} />}

      {!ctx.value.isNew && <>
        <h3>{WorkLogEntity.nicePluralName()}</h3>
        <SearchControl
          showGroupButton
          findOptions={{
            queryName: WorkLogEntity,
            includeDefaultFilters: false,
            filterOptions: [{ token: WorkLogEntity.token(a => a.entity.billable!.delimitationDocument), value: ctx.value }],
            groupResults: true,
            columnOptions: [
              { token: WorkLogEntity.token(a => a.user) },
              { token: WorkLogEntity.token(a => a.entity.billable!.orderPosition) },
              { token: WorkLogEntity.token(a => a.duration).sum() },
            ],
            columnOptionsMode: "ReplaceAll"
          }}
          create={false}
          deps={[ctx.value]}

          extraButtons={sc => [
            { order: -1.1, button: <Button variant="success" onClick={() => addBillableWorkLogs(sc, ctx.value)}>{DelimitationDocumentMessage.AddBillableWorkLogs.niceToString()}</Button> },
            { order: -1.2, button: <Button variant="danger" disabled={!sc.state.selectedRows?.length} onClick={() => removeBillableWorkLogs(sc, ctx.value)}>{DelimitationDocumentMessage.RemoveBillableWorkLogs.niceToString()}</Button> },
          ]}
        />
      </>
      }
      {ctx.value.state != 'Draft' && <>
        <h3>{DelimitationLineEntity.nicePluralName()}</h3>
        <SearchControl
          findOptions={{
            queryName: DelimitationLineEntity,
            filterOptions: [{ token: DelimitationLineEntity.token(a => a.delimitationDocument), value: ctx.value }],
          }}
          deps={[ctx.value]} />
      </>
      }
    </div>
  );
}

async function addBillableWorkLogs(sc: SearchControlLoaded, entity: DelimitationDocumentEntity): Promise<void> {

  var billableLogs = await Finder.findMany<WorkLogEntity>({
    queryName: WorkLogEntity,
    includeDefaultFilters: false,
    filterOptions: [
      { token: WorkLogEntity.token(a => a.entity.billable), operation: "DistinctTo", value: null, frozen: true },
      { token: WorkLogEntity.token(a => a.entity.billable!.delimitationDocument), value: null, frozen: true },
      { token: WorkLogEntity.token(a => a.date).expression<string>("MonthStart"), value: entity.month, frozen: true },
    ],
    groupResults: true,
    columnOptions: [
      { token: WorkLogEntity.token(a => a.user) },
      { token: WorkLogEntity.token(a => a.billable!.orderPosition) },
      { token: WorkLogEntity.token(a => a.duration).sum() },
    ],
    columnOptionsMode: "ReplaceAll"
  }, { searchControlProps: { showGroupButton: true } });

  if (billableLogs == null)
    return;

  Operations.API.executeMultiple(billableLogs, WorkLogOperation.AddToDelimitationDocument, {}, toLite(entity)).then(() => sc.doSearchPage1(true));
}

async function removeBillableWorkLogs(sc: SearchControlLoaded, entity: DelimitationDocumentEntity): Promise<void> {
  var billableLogs = sc.props.findOptions.groupResults ? await sc.getGroupedSelectedEntities() : sc.getSelectedEntities();

  if (billableLogs.length == 0)
    return;

  Operations.API.executeMultiple(billableLogs, WorkLogOperation.RemoveFromDelimitationDocument, {}, toLite(entity)).then(() => sc.doSearchPage1(true));
}
