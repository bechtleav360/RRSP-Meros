import * as React from 'react'
import { RouteObject } from 'react-router'
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as AppContext from "@framework/AppContext"
import { EntityCombo } from '@framework/Lines';
import { ImportComponent } from '@framework/ImportComponent'
import { EventEntity, MilestoneRoadmapMixin, RoadmapEntity, RoadmapMessage, RoadmapTopicEntity } from './Meros.Roadmap'
import { MilestoneEntity } from '../Meros.Protocol/Meros.Protocol'

export function start(options: { routes: RouteObject[] }) {

  options.routes.push({ path: "/roadmap/:roadmapId?", element: <ImportComponent onImport={() => import("./Templates/RoadmapPage")} /> });

  Navigator.addSettings(new EntitySettings(RoadmapEntity, m => import('./Templates/Roadmap')));
  Navigator.addSettings(new EntitySettings(RoadmapTopicEntity, m => import('./Templates/RoadmapTopic')));
  Navigator.addSettings(new EntitySettings(EventEntity, m => import('./Templates/Event')));

  Navigator.getSettings(MilestoneEntity)?.overrideView(vr => {
    vr.insertAfterLine(a => a.responsible, ctx => [
      <EntityCombo ctx={ctx.subCtx(MilestoneRoadmapMixin).subCtx(m => m.roadmapTopic)}
        findOptions={{
          queryName: RoadmapTopicEntity,
          filterOptions: [{ token: RoadmapTopicEntity.token(t => t.roadmap.entity?.project), value: ctx.value.project }]
        }}
      />]);

    vr.replaceFindOptions((fo, e) => fo.queryName == MilestoneEntity && e.type == EntityCombo, fo => {
      fo.filterOptions?.push({ token: MilestoneEntity.token(m => m.entity).mixin(MilestoneRoadmapMixin).append(m => m.roadmapTopic), operation: 'DistinctTo', value: null})
    });

  })

  Finder.addSettings({
    queryName: RoadmapEntity,
    formatters: {
      "RoadmapChart": new Finder.CellFormatter((val, ctx) => val && <a href="#" onClick={e => AppContext.pushOrOpenInTab(`/roadmap/${val}`, e)}>{RoadmapMessage.RoadmapChart.niceToString()} </a>, true)
    },
  });

}

export function stripHtml(html: string) {
  let tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}
