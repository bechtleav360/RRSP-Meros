import * as React from 'react'
import { TypeContext, AutoLine, ColorLine, EntityStrip } from '@framework/Lines'
import { EventEntity, PlanBaselineEntity, ProjectPlanEntity } from '../Meros.PlanningProject.WorkPackage';
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { PlanningRoleEntity } from '../../Base/Meros.PlanningProject.Base';

export default function ProjectPlan(p: { ctx: TypeContext<ProjectPlanEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 6 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
          <AutoLine ctx={ctx.subCtx(s => s.workingDaysPerWeek)} />
          <AutoLine ctx={ctx.subCtx(s => s.weeksPerSprint)} />
          <ColorLine ctx={ctx.subCtx(s => s.baselineColor)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.startDate)} />
          <AutoLine ctx={ctx.subCtx(s => s.endDate)} />
          <AutoLine ctx={ctx.subCtx(s => s.riskDrivenEffortWeight)} />
          <AutoLine ctx={ctx.subCtx(s => s.planTolerance)} />
          <EntityStrip ctx={ctx.subCtx(s => s.events)} findOptions={{
            queryName: EventEntity,
            filterOptions: [{ token: EventEntity.token(a => a.project), value: ctx.value.project, frozen: true }]
          }} />
        </div>
      </div>
      {!ctx.value.isNew && <SearchControl showTitle='h5' findOptions={{ queryName: PlanBaselineEntity, filterOptions: [{ token: PlanBaselineEntity.token(pr => pr.projectPlan), value: ctx.value }] }} />}
      <SearchControl showTitle='h5' findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(pr => pr.project), value: ctx.value.project }] }} />
    </div>
  );
}

