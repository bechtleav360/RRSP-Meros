import React from "react";
import { AutoLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PlannedCapacityEntity, PortfolioGoalEntity } from "../Meros.Portfolio";

export default function PortfolioGoal(p: { ctx: TypeContext<PortfolioGoalEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.portfolio)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.acceptedBy)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.deadline)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(a => a.title)} />
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
      <AutoLine ctx={ctx.subCtx(a => a.otherInformation)} />
      <EntityTable ctx={ctx.subCtx(a => a.keyResults)} />
    </div>
  );
}
