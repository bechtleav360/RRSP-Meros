import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, AutoLine, TextBoxLine } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { MilestoneRoadmapMixin, RoadmapEntity, RoadmapTopicEntity } from '../Meros.Roadmap';
import { MilestoneEntity } from '../../Meros.Protocol/Meros.Protocol';
import { DecryptCtx, LockedLine, UnlockedButton } from '../../Meros.Project/Cryptography';
import { JavascriptMessage } from '@framework/Signum.Entities';

export default function RoadmapTopic(p: { ctx: TypeContext<RoadmapTopicEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  var projectInfo = Finder.useInDBMany(ctx.value.roadmap, {
    project: RoadmapEntity.token(r => r.project),
    isEncrypted: RoadmapEntity.token(r => r.project.entity?.enableEncryption)
  }, [ctx.value]);

  if (projectInfo === undefined)
    return <>{JavascriptMessage.loading.niceToString()}</>

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.roadmap)} readOnly />
          {projectInfo?.project && < DecryptCtx
            onlySetOnBlur
            ctx={ctx.subCtx(r => r.name)}
            project={projectInfo.project}
            children={opt => {
              if (opt.isLoading)
                return <>{JavascriptMessage.loading.niceToString()}</>;
              return (opt.ctx ? <TextBoxLine ctx={opt.ctx} valueHtmlAttributes={{ onBlur: opt.onBlur }}
                extraButtons={() => opt.isEncryped && <UnlockedButton project={projectInfo!.project} />}
              /> : <LockedLine ctx={ctx.subCtx(r => r.name)} project={projectInfo!.project} />);
            }} />}
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.color)} />
        </div>
      </div>
      <EntityStrip ctx={ctx.subCtx(t => t.milestones, { labelColumns: 2 })} vertical
        findOptions={{
          queryName: MilestoneEntity,
          filterOptions: [
            { token: MilestoneEntity.token(m => m.project), value: projectInfo?.project },
            { token: MilestoneEntity.token(m => m.entity).mixin(MilestoneRoadmapMixin).append(m => m.roadmapTopic), value: null},
          ]
        }}
      />
    </div>
  );
}

