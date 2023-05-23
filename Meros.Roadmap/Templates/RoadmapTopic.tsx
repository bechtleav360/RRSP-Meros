import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, ValueLine } from '@framework/Lines'
import { useInDB } from '@framework/Finder';
import { MilestoneRoadmapMixin, RoadmapEntity, RoadmapTopicEntity } from '../Meros.Roadmap';
import { MilestoneEntity } from '../../Meros.Protocol/Meros.Protocol';

export default function RoadmapTopic(p: { ctx: TypeContext<RoadmapTopicEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  var project = useInDB(ctx.value.roadmap, RoadmapEntity.token(r => r.project), [ctx.value]);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.roadmap)} readOnly />
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.color)} />
        </div>
      </div>
      <EntityStrip ctx={ctx.subCtx(t => t.milestones, { labelColumns: 2 })} vertical
        findOptions={{
          queryName: MilestoneEntity,
          filterOptions: [
            { token: MilestoneEntity.token(m => m.project), value: project },
            { token: MilestoneEntity.token(m => m.entity).mixin(MilestoneRoadmapMixin).append(m => m.roadmapTopic), value: null},
          ]
        }}
      />
    </div>
  );
}

