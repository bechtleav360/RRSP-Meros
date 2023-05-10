import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, ValueLine } from '@framework/Lines'
import { RoadmapEntity, RoadmapMessage, RoadmapTopicEntity } from '../Agile360.ProMT'
import * as AppContext from "@framework/AppContext"
import { SearchControl } from '@framework/Search';


export default function Roadmap(p: { ctx: TypeContext<RoadmapEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      {!ctx.value.isNew && <div className="d-flex justify-content-end my-2">
        <button className="btn btn-outline-success " onClick={e => AppContext.pushOrOpenInTab(`/roadmap/${ctx.value.id}`, e)}>
          {RoadmapMessage.RoadmapChart.niceToString()}
        </button>
      </div>}
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.project)} readOnly />
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(r => r.startDate)} />
          <ValueLine ctx={ctx.subCtx(r => r.endDate)} />
        </div>
        <div className="mb-2">
          <EntityStrip ctx={ctx.subCtx(r => r.events)} vertical labelColumns={2}/>
        </div>
        
        {!ctx.value.isNew &&
          <fieldset>
            <legend>{RoadmapTopicEntity.nicePluralName()}</legend>
            <SearchControl
              findOptions={{
                queryName: RoadmapTopicEntity,
                filterOptions: [{ token: RoadmapTopicEntity.token(t => t.roadmap), value: ctx.value }]
              }}
            />
          </fieldset>}
      </div>
    </div>
  );
}

