import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { ProjectMemberEntity } from '../../../Meros.Project/Meros.Project';
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { PlanningRoleEntity } from '../Meros.Planning.Base';

export default function PlanningRole(p: { ctx: TypeContext<PlanningRoleEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
          <AutoLine ctx={ctx.subCtx(s => s.team)} />
        </div>
        <div className="col-sm-6">
          {ctx.value.project && < ProjectMemberLine ctx={ctx.subCtx(s => s.member)} project={ctx.value.project} />}
          <AutoLine ctx={ctx.subCtx(s => s.capacity)} />
          <AutoLine ctx={ctx.subCtx(s => s.isRASCI)} />
        </div>
      </div>
    </div>
  );
}

