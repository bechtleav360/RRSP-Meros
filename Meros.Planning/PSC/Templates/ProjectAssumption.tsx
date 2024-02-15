import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectAssumptionEntity, ProjectGoalEntity } from "../Meros.Planning.PSC";

export default function ProjectAssumption(p: { ctx: TypeContext<ProjectAssumptionEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />
      <AutoLine ctx={ctx.subCtx(s => s.validatedBy)} />
      <AutoLine ctx={ctx.subCtx(s => s.deadline)} />
      <AutoLine ctx={ctx.subCtx(s => s.validationStatus)} />
      <AutoLine ctx={ctx.subCtx(s => s.otherInformation)} />
      <AutoLine ctx={ctx.subCtx(s => s.isRisk)} />
      <AutoLine ctx={ctx.subCtx(s => s.risk)} />
    </div>
  );
}
