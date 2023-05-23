import * as React from 'react'
import { EntityStrip, TypeContext, ValueLine } from '@framework/Lines';
import { PlanningGroupEntity } from '../Meros.Planning';

export default function PlanningGroup(p: { ctx: TypeContext<PlanningGroupEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div className="row">
      <div className="col-sm-6">
        <ValueLine ctx={ctx.subCtx(b => b.name)} />
        <EntityStrip ctx={ctx.subCtx(b => b.projects)} vertical />
      </div>
      <div className="col-sm-6">
        <EntityStrip ctx={ctx.subCtx(b => b.users)} vertical />
      </div>
    </div>
  );
}
