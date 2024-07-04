import * as React from 'react'
import { EntityStrip, TypeContext, AutoLine } from '@framework/Lines';
import { PlanningGroupEntity } from '../Meros.Project';

export default function PlanningGroup(p: { ctx: TypeContext<PlanningGroupEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div className="row">
      <div className="col-sm-6">
        <AutoLine ctx={ctx.subCtx(b => b.name)} />
        <EntityStrip ctx={ctx.subCtx(b => b.projects)} vertical />
      </div>
      <div className="col-sm-6">
        <EntityStrip ctx={ctx.subCtx(b => b.users)} vertical />
      </div>
    </div>
  );
}
