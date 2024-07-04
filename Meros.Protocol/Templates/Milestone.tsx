import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, AutoLine, TextBoxLine, TextAreaLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { MilestoneEntity, ProjectProtocolMixin, ProtocolPointEntity } from '../Meros.Protocol';
import { JavascriptMessage } from '@framework/Signum.Entities';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { DecryptCtx, LockedLine, UnlockedButton } from '../../Meros.Project/Cryptography';

export default function Milestone(p: { ctx: TypeContext<MilestoneEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.project)} readOnly />
          {ctx.value.project && <DecryptCtx
            onlySetOnBlur
            ctx={ctx.subCtx(m => m.name)}
            project={ctx.value.project}
            children={opt => {
              if (opt.isLoading)
                return <>{JavascriptMessage.loading.niceToString()}</>;
              return (opt.ctx ? <TextBoxLine ctx={opt.ctx} valueHtmlAttributes={{ onBlur: opt.onBlur }}
                extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
              /> : <LockedLine ctx={ctx.subCtx(r => r.name)} project={ctx.value.project} />);
            }} />}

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
      {ctx.value.project && <DecryptCtx
        onlySetOnBlur
        ctx={ctx.subCtx(m => m.description)}
        project={ctx.value.project}
        children={opt => {
          if (opt.isLoading)
            return <>{JavascriptMessage.loading.niceToString()}</>;
          return (opt.ctx ? <TextAreaLine ctx={opt.ctx} labelColumns={2} valueHtmlAttributes={{ onBlur: opt.onBlur }}
            extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
          /> : <LockedLine ctx={ctx.subCtx(m => m.description, { labelColumns: 2 })} project={ctx.value.project} />);
        }} />}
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
