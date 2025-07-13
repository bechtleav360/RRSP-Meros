import React from "react";
import { AutoLine, EntityLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PlannedCapacityEntity, PortfolioRelationshipEntity, ProjectInitiationRequestEntity} from "../Meros.Portfolio";

export default function PortfolioRelationship(p: { ctx: TypeContext<PortfolioRelationshipEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.source)} readOnly />
        </div>
        <div className="col-sm-4">
          <EntityLine ctx={ctx.subCtx(a => a.related)} />          
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.type)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
    </div>
  );
}
