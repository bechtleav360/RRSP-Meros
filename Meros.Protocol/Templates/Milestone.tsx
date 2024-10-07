import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, AutoLine, TextBoxLine, TextAreaLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { MilestoneEntity, ProjectProtocolMixin, ProtocolPointEntity } from '../Meros.Protocol';
import { JavascriptMessage } from '@framework/Signum.Entities';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { DecryptCtx, LockedContent, LockedLine, UnlockedButton } from '../../Meros.Project/Cryptography';
import HtmlEditorLine from '../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';
import ProjectMemberLine from '../../Meros.Project/Templates/ProjectMemberLine';

export default function Milestone(p: { ctx: TypeContext<MilestoneEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.project)} readOnly />
          {ctx.value.project && <DecryptCtx
            ctx={ctx.subCtx(m => m.name)}
            project={ctx.value.project}
            children={opt => {
              if (opt.isLoading)
                return <>{JavascriptMessage.loading.niceToString()}</>;
              return (opt.ctx ? <TextBoxLine ctx={opt.ctx} 
                extraButtons={() => opt.isEncryped && <UnlockedButton project={ctx.value.project} />}
              /> : <LockedLine ctx={ctx.subCtx(r => r.name)} project={ctx.value.project} />);
            }} />}

          <AutoLine ctx={ctx.subCtx(m => m.startDate)} />
          <AutoLine ctx={ctx.subCtx(m => m.targetDate)} />
          <AutoLine ctx={ctx.subCtx(m => m.uncertainity)} />
        </div>
        <div className="col-sm-6">
          <ProjectMemberLine ctx={ctx.subCtx(m => m.responsible)} project={ctx.value.project} />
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
      <span >
        <label className="label-sm">{MilestoneEntity.nicePropertyName(m => m.description)}</label>
        {ctx.value.project && <DecryptCtx
          ctx={ctx.subCtx(t => t.description)}
          project={ctx.value.project}
          children={opt => {
            if (opt.isLoading)
              return <>{JavascriptMessage.loading.niceToString()}</>;
            return (<div className="d-flex align-items-baseline">
              {opt.isEncryped && <LockedContent project={ctx.value.project} unlocked={opt.ctx !== undefined} />}
              {opt.ctx !== undefined && <HtmlEditorLine
                ctx={opt.ctx}
                small
                htmlAttributes={{ style: { width: "100%", backgroundColor: opt.ctx.readOnly ? "#e9ecef" : "" } }}
                readOnly={opt.ctx.readOnly}
                toolbarButtons={() => <div />}
                spellCheck
              />}
            </div>);
          }} />}

      </span>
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
