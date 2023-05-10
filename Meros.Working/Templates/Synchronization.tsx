import { DateTime } from 'luxon'
import * as React from 'react'
import { SynchronizationEntity, ProjectEntity, LabelEntity, TaskEntity, BoardEntity, ColumnEntity, CommentEntity, AttachmentEntity, TaskRelationshipEntity, ProjectMemberEntity } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode, SearchValueLine, ColumnOption, FilterOption } from '@framework/Search'
import { QueryTokenString, QueryKey, PseudoType } from '@framework/Reflection';
import { Entity } from '@framework/Signum.Entities';

export default function Synchronization(p: { ctx: TypeContext<SynchronizationEntity> }) {


  function getChanges(ctx: TypeContext<SynchronizationEntity>, query: QueryKey | PseudoType, filterOptions: FilterOption[], columns?: ColumnOption[]) {

    var mo = DateTime.fromISO(ctx.value.transactionStart);

    const startDate = mo.plus({ second: -10 }).toISO();
    const endDate = mo.plus({ second: 10 }).toISO();

    var timeColumns = [
      { token: QueryTokenString.entity<Entity>().append(e => e.id) },
      { token: QueryTokenString.entity().systemValidFrom() },
      { token: QueryTokenString.entity().systemValidTo() },
    ] as ColumnOption[];

    return (<SearchValueLine ctx={ctx} findOptions={{
      queryName: query,
      filterOptions: filterOptions.concat([
        {
          groupOperation: "Or",
          filters: [{
            groupOperation: "And",
            filters: [
              { token: QueryTokenString.entity().systemValidFrom(), operation: "GreaterThanOrEqual", value: startDate },
              { token: QueryTokenString.entity().systemValidFrom(), operation: "LessThan", value: endDate },
            ]
          }, {
            groupOperation: "And",
            filters: [
              { token: QueryTokenString.entity().systemValidTo(), operation: "GreaterThanOrEqual", value: startDate },
              { token: QueryTokenString.entity().systemValidTo(), operation: "LessThan", value: endDate },
            ]
          }]
        }
      ]),
      systemTime: ({
        mode: "Between",
        startDate: startDate,
        endDate: endDate,
        joinMode: "FirstCompatible"
      }),
      columnOptionsMode: columns == null ? "InsertStart" : "ReplaceAll",
      columnOptions: columns == null ? timeColumns : [...timeColumns, ...columns],
      orderOptions: [
        { token: QueryTokenString.entity().append(e => e.id), orderType: "Ascending" },
        { token: QueryTokenString.entity().systemValidFrom(), orderType: "Ascending" },
      ]
    }} />);
  }

  const ctx = p.ctx;
  const proj = ctx.value.project;
  return (
    <div>
      <ValueLine ctx={ctx.subCtx(t => t.maxDate)} />
      <ValueLine ctx={ctx.subCtx(t => t.transactionStart)} />
      <EntityLine ctx={ctx.subCtx(t => t.project)} />
      {getChanges(ctx, ProjectEntity, [{ token: ProjectEntity.token(a => a.entity), value: proj }])}
      {getChanges(ctx, ProjectMemberEntity, [{ token: ProjectMemberEntity.token(a => a.project), value: proj }])}
      {getChanges(ctx, LabelEntity, [{ token: LabelEntity.token(l => l.entity.project), value: proj}])}
      {getChanges(ctx, TaskEntity, [{ token: TaskEntity.token(l => l.entity.project), value: proj}])}
      {getChanges(ctx, TaskRelationshipEntity, [{ token: TaskRelationshipEntity.token(a => a.entity.fromTask!.entity!.project), value: proj}])}
      {getChanges(ctx, BoardEntity, [{ token: BoardEntity.token(l => l.entity.project), value: proj}])}
      {getChanges(ctx, ColumnEntity, [{ token: BoardEntity.token(l => l.entity.project), value: proj}])}
      {getChanges(ctx, CommentEntity, [{ token: CommentEntity.token(l => l.entity.task.entity!.project), value: proj}])}
      {getChanges(ctx, AttachmentEntity, [{ token: AttachmentEntity.token(l => l.entity.task.entity!.project), value: proj}])}
     </div>
  );
}
