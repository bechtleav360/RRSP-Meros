import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search';
import { MilestoneEntity, ProtocolPointEntity } from '../Meros.Protocol';

export default function Milestone(p: { ctx: TypeContext<MilestoneEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.project)} readOnly />
          <ValueLine ctx={ctx.subCtx(m => m.name)} />
          <ValueLine ctx={ctx.subCtx(m => m.startDate)} />
          <ValueLine ctx={ctx.subCtx(m => m.targetDate)} />
          <ValueLine ctx={ctx.subCtx(m => m.uncertainity)} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.responsible)} />
          <EntityCombo ctx={ctx.subCtx(m => m.prerequisiteMilestone)}
            findOptions={{
              queryName: MilestoneEntity,
              filterOptions: [
                { token: MilestoneEntity.token(m => m.project), value: ctx.value.project },
                ctx.value.isNew ? undefined : { token: MilestoneEntity.token(m => m.entity), operation: 'DistinctTo', value: ctx.value },
                ctx.value.isNew ? undefined : { token: MilestoneEntity.token(m => m.entity.prerequisiteMilestone), operation: 'DistinctTo', value: ctx.value }
              ]
            }}
          />
          <ValueLine ctx={ctx.subCtx(m => m.color)} />
        </div>
      </div>
      <ValueLine ctx={ctx.subCtx(m => m.description, { labelColumns: 2 })} />
      {!ctx.value.isNew && <fieldset>
        <legend>To Do</legend>
        <SearchControl
          findOptions={{
            queryName: ProtocolPointEntity,
            filterOptions: [
              { token: ProtocolPointEntity.token(pp => pp.project), value: ctx.value.project },
              { token: ProtocolPointEntity.token(pp => pp.entity.milestone), value: ctx.value },
            ]
          }}

        />
      </fieldset>}
    </div>
  );
}
