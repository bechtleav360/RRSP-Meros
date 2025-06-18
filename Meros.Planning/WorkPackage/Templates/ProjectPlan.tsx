import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { PlanBaselineEntity, ProjectPlanEntity } from '../Meros.Planning.WorkPackage';
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { PlanningRoleEntity } from '../../Base/Meros.Planning.Base';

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
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.startDate)} />
          <AutoLine ctx={ctx.subCtx(s => s.endDate)} />
          <AutoLine ctx={ctx.subCtx(s => s.riskDrivenEffortWeight)} />
          <AutoLine ctx={ctx.subCtx(s => s.planTolerance)} />
        </div>
      </div>
      {!ctx.value.isNew && <SearchControl showTitle='h5' findOptions={{ queryName: PlanBaselineEntity, filterOptions: [{ token: PlanBaselineEntity.token(pr => pr.projectPlan), value: ctx.value }] }} />}
      <SearchControl showTitle='h5' findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(pr => pr.project), value: ctx.value.project }] }} />
    </div>
  );
}

