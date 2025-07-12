import React from "react";
import { AutoLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PlannedCapacityEntity } from "../Meros.Portfolio";

export default function PlannedCapacity(p: { ctx: TypeContext<PlannedCapacityEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>

      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.organizationalUnit)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.portfolio)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.projectInitiationRequest)} />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.startDate)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.endDate)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.capacityAmount)} />
        </div>
      </div>


    </div>
  );
}
