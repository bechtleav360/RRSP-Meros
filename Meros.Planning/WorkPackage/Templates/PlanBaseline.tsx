import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { PlanBaselineEntity } from '../Meros.Planning.WorkPackage';

export default function ProjectPlan(p: { ctx: TypeContext<PlanBaselineEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.projectPlan)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.date)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.version)} readOnly />
        </div>
      </div>
    </div>
  );
}
