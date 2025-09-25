import React from "react";
import { AutoLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PlannedCapacityEntity } from "../Meros.PortfolioExt";

export default function PlannedCapacity(p: { ctx: TypeContext<PlannedCapacityEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.role)} readOnly={ctx.value.parent ? true : undefined} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.source)} readOnly />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.startDate)} readOnly={ctx.value.parent ? true : undefined} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.endDate)} readOnly={ctx.value.parent ? true : undefined} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.capacityAmount)} />
        </div>
      </div>
    </div>
  );
}
