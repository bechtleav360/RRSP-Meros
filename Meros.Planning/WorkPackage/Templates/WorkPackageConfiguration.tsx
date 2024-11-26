import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectWorkPackageEntity, WorkPackageConfigurationEntity } from "../Meros.Planning.WorkPackage";

export default function WorkPackageConfiguration(p: { ctx: TypeContext<WorkPackageConfigurationEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 6});

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.weeksPerSprint)} />
          <AutoLine ctx={ctx.subCtx(s => s.workingDaysPerWeek)} />
          <AutoLine ctx={ctx.subCtx(s => s.hideWeekNumber)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.riskDrivenEffortWeight)} />
          <AutoLine ctx={ctx.subCtx(s => s.planTolerance)} />
          <AutoLine ctx={ctx.subCtx(s => s.startDate)} />
          <AutoLine ctx={ctx.subCtx(s => s.endDate)} />
          <AutoLine ctx={ctx.subCtx(s => s.hidePastSprints)} />
        </div>
      </div>
    </div>
  );
}
