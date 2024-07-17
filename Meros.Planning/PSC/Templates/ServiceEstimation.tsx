import * as React from 'react';
import { TypeContext, AutoLine } from '@framework/Lines';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { ServiceEstimationModel } from '../Meros.Planning.PSC';
import { DateTime } from 'luxon';
import { JavascriptMessage } from '@framework/Signum.Entities';


export default function ServiceEstimation(p: { ctx: TypeContext<ServiceEstimationModel>; }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var project = Navigator.useFetchInState(ctx.value.project);

  React.useEffect(() => {
    ctx.value.startDate = project?.plannedStartDate!;
    ctx.value.endDate = project?.plannedEndDate!;
    forceUpdate();
  }, [project]);
  
  if (project === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  ctx.value.numberOfWeeks = ctx.value.startDate && ctx.value.endDate ? Math.round(DateTime.fromISO(ctx.value.endDate).diff(DateTime.fromISO(ctx.value.startDate), 'weeks').weeks) : 0;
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
