import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectAssumptionEntity, ProjectGoalEntity } from "../Meros.Planning.PSC";
import { BorderedHtml } from "../PSCClient";

export default function ProjectAssumption(p: { ctx: TypeContext<ProjectAssumptionEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.validatedBy)} />
      <AutoLine ctx={ctx.subCtx(s => s.deadline)} />
      <AutoLine ctx={ctx.subCtx(s => s.validationStatus)} />
      <AutoLine ctx={ctx.subCtx(s => s.isRisk)} />
      <AutoLine ctx={ctx.subCtx(s => s.risk)} />
      {BorderedHtml(ctx.subCtx(s => s.description), () => null, { minHeight: 50 })}
      {BorderedHtml(ctx.subCtx(s => s.otherInformation), () => null, { minHeight: 50 })}
    </div>
  );
}
