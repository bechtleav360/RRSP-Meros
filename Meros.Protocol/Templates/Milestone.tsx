import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, AutoLine, TextBoxLine, TextAreaLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search';
import * as Finder from '@framework/Finder';
import { MilestoneEntity, ProjectProtocolMixin, ProtocolPointEntity } from '../Meros.Protocol';
import { JavascriptMessage } from '@framework/Signum.Entities';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { DecryptCtx, LockedLine, UnlockedButton } from '../../Meros.Project/Cryptography';

export default function Milestone(p: { ctx: TypeContext<MilestoneEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var isEncrypted = Finder.useInDB(ctx.value.project, ProjectEntity.token(p => p.entity.enableEncryption), [ctx.value.project]);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.project)} readOnly />
          <DecryptCtx
            ctx={ctx.subCtx(m => m.name)}
            encryptedProject={isEncrypted ? ctx.value.project : null}
            children={opt => {
              if (opt.isLoading)
                return <>{JavascriptMessage.loading.niceToString()}</>;
              return (opt.ctx ? <TextBoxLine ctx={opt.ctx}
                extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
              /> : <LockedLine ctx={ctx.subCtx(r => r.name)} project={ctx.value.project} />);
            }} /> 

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
      <DecryptCtx
        ctx={ctx.subCtx(m => m.description)}
        encryptedProject={isEncrypted ? ctx.value.project : null}
        children={opt => {
          if (opt.isLoading)
            return <>{JavascriptMessage.loading.niceToString()}</>;
          return (opt.ctx ? <TextAreaLine ctx={opt.ctx} labelColumns={2}
            extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
          /> : <LockedLine ctx={ctx.subCtx(m => m.description, { labelColumns: 2 })} project={ctx.value.project} />);
        }} /> 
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
