import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { MilestoneEntity, ProtocolPointEntity, RoadmapTopicEntity } from '../Agile360.ProMT';
import { SearchControl } from '@framework/Search';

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
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.responsible)} />
          <EntityCombo ctx={ctx.subCtx(m => m.roadmapTopic)}
            findOptions={{
              queryName: RoadmapTopicEntity,
              filterOptions: [{ token: RoadmapTopicEntity.token(t => t.roadmap.entity?.project), value: ctx.value.project }]
            }}
          />
          <EntityCombo ctx={ctx.subCtx(m => m.prerequisiteMilestone)}
            findOptions={{
              queryName: MilestoneEntity,
              filterOptions: [
                { token: MilestoneEntity.token(m => m.project), value: ctx.value.project },
                { token: MilestoneEntity.token(m => m.entity), operation: 'DistinctTo', value: ctx.value},
                { token: MilestoneEntity.token(m => m.entity.roadmapTopic), operation: 'DistinctTo', value: null },
                { token: MilestoneEntity.token(m => m.entity.prerequisiteMilestone), operation: 'DistinctTo', value: ctx.value }
              ]
            }}
          />
          <ValueLine ctx={ctx.subCtx(m => m.color)} />
          <ValueLine ctx={ctx.subCtx(m => m.addToRisk)} />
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
