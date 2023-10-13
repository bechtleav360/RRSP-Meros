import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, AutoLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search';
import { MilestoneEntity, ProtocolPointEntity } from '../Meros.Protocol';

export default function Milestone(p: { ctx: TypeContext<MilestoneEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(m => m.name)} />
          <AutoLine ctx={ctx.subCtx(m => m.startDate)} />
          <AutoLine ctx={ctx.subCtx(m => m.targetDate)} />
          <AutoLine ctx={ctx.subCtx(m => m.uncertainity)} />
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
          <AutoLine ctx={ctx.subCtx(m => m.color)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(m => m.description, { labelColumns: 2 })} />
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
