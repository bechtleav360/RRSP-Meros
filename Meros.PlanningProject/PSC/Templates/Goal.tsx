import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { GoalEntity } from "../Meros.PlanningProject.PSC";
import { renderBorderedHtml } from "../PSCClient";

export default function Goal(p: { ctx: TypeContext<GoalEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.domain)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.parent)} />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.deadline)} />
      <AutoLine ctx={ctx.subCtx(s => s.acceptedBy)} />
      <AutoLine ctx={ctx.subCtx(s => s.progress)} />
      {renderBorderedHtml(ctx.subCtx(s => s.description), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(s => s.keyResults), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(s => s.otherInformation), () => null, { minHeight: 52 })}
    </div>
  );
}
