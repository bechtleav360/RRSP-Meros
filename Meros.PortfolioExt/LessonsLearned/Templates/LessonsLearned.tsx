import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { LessonsLearnedEntity } from '../Meros.PortfolioExt.LessonsLearned';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import MarkdownLine from '../../../Meros.PlanningProject/Base/Templates/MarkdownLine';

export default function LessonsLearned(p: { ctx: TypeContext<LessonsLearnedEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>
      <div className="row">
        <div className="col-sm-8">
          <AutoLine ctx={ctx.subCtx(l => l.domain)} readOnly />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(l => l.visibility)} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(l => l.type)} onChange={e => {
            if (ctx.value.type != 'Problem' && ctx.value.resolution != null) {
              ctx.value.resolution = null;
            }
            forceUpdate();
          }} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(l => l.title)} />
      <MarkdownLine ctx={ctx.subCtx(b => b.description)} />
      {ctx.value.type == 'Problem' && <MarkdownLine ctx={ctx.subCtx(b => b.resolution)} />}
    </div>
  );
}
