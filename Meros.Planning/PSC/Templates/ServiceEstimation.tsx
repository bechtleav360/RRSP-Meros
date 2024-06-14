import * as React from 'react';
import { TypeContext, AutoLine } from '@framework/Lines';
import { useForceUpdate } from '@framework/Hooks';
import { ServiceEstimationModel } from '../Meros.Planning.PSC';
import { DateTime } from 'luxon';


export default function ServiceEstimation(p: { ctx: TypeContext<ServiceEstimationModel>; }) {
    const forceUpdate = useForceUpdate();
    var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
    var startD = ctx.value.startDate ? DateTime.fromISO(ctx.value.startDate) : undefined;
    var endD = ctx.value.endDate ? DateTime.fromISO(ctx.value.endDate) : undefined;

    ctx.value.numberOfWeeks = startD && endD ? Math.round(endD.diff(startD, 'weeks').weeks) : 0;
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
