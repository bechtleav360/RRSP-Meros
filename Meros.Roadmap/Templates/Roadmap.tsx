import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, AutoLine, TextBoxLine } from '@framework/Lines'
import * as AppContext from "@framework/AppContext"
import * as Finder from "@framework/Finder"
import { SearchControl } from '@framework/Search';
import { EventEntity, RoadmapEntity, RoadmapMessage, RoadmapTopicEntity } from '../Meros.Roadmap';
import { DecryptCtx, LockedContent, LockedLine, UnlockedButton } from '../../Meros.Protocol/Cryptography';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ProjectProtocolMixin } from '../../Meros.Protocol/Meros.Protocol';
import { JavascriptMessage } from '@framework/Signum.Entities';


export default function Roadmap(p: { ctx: TypeContext<RoadmapEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var isEncrypted = Finder.useInDB(ctx.value.project, ProjectEntity.token(p => p.entity.enableEncryption), [ctx.value.project]);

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
          <DecryptCtx
            ctx={ctx.subCtx(r => r.name)}
            encryptedProject={isEncrypted ? ctx.value.project : null}
            children={opt => {
              if (opt.isLoading)
                return <>{JavascriptMessage.loading.niceToString()}</>;
              return (opt.ctx ? <TextBoxLine ctx={opt.ctx} 
                  extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} /> }
                />: <LockedLine ctx={ctx.subCtx(r => r.name)} project={ctx.value.project} />);
            }} />          
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.startDate)} />
          <AutoLine ctx={ctx.subCtx(r => r.endDate)} />
        </div>
        <div className="mb-2">
          <EntityStrip ctx={ctx.subCtx(r => r.events)} vertical labelColumns={2} 
            findOptions={{ queryName: EventEntity, filterOptions: [{ token: EventEntity.token(e => e.project), value: ctx.value.project, frozen: true }] }} />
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

