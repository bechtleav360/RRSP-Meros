import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ConstraintEntity, GoalEntity } from "../Meros.PlanningProject.PSC";
import { renderBorderedHtml } from "../PSCClient";

export default function Constraint(p: { ctx: TypeContext<ConstraintEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.domain)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.owner)} />
      <AutoLine ctx={ctx.subCtx(s => s.eventDate)} />
      <AutoLine ctx={ctx.subCtx(s => s.isEvent)} />
      <AutoLine ctx={ctx.subCtx(s => s.event)} />
      {renderBorderedHtml(ctx.subCtx(s => s.description), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(s => s.otherInformation), () => null, { minHeight: 52 })}
    </div>
  );
}
