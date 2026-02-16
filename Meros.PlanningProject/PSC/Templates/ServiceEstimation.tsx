import * as React from 'react';
import { TypeContext, AutoLine } from '@framework/Lines';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { ServiceEstimationModel } from '../Meros.PlanningProject.PSC';
import { DateTime } from 'luxon';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { Lite } from '@framework/Signum.Entities';
import { ProgramEntity } from '../../../Meros.Project/Program/Meros.Project.Program';

export default function ServiceEstimation(p: { ctx: TypeContext<ServiceEstimationModel>; }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var domain = Navigator.useFetchInState(ctx.value.domain);

  React.useEffect(() => {
    if (ProjectEntity.isInstance(domain)) {
      ctx.value.startDate = domain.plannedStartDate!;
      ctx.value.endDate = domain.plannedEndDate!;
    } else if (ProgramEntity.isInstance(domain)) {
      ctx.value.startDate = domain.plannedStartDate!;
      ctx.value.endDate = domain.plannedEndDate!;
    }
    forceUpdate();
  }, [domain]);
  
  ctx.value.numberOfWeeks = ctx.value.startDate && ctx.value.endDate ? DateTime.fromISO(ctx.value.endDate).diff(DateTime.fromISO(ctx.value.startDate), 'weeks').weeks : 0;
  ctx.value.totalValue = Math.ceil(ctx.value.numberOfWeeks * (ctx.value.hoursPerWeek ?? 0) / 8);

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.startDate)} onChange={forceUpdate} />
      <AutoLine ctx={ctx.subCtx(s => s.endDate)} onChange={forceUpdate} />
      <AutoLine ctx={ctx.subCtx(s => s.numberOfWeeks)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.hoursPerWeek)} onChange={forceUpdate} />
      <AutoLine ctx={ctx.subCtx(s => s.totalValue)} readOnly />
    </div>
  );
}
