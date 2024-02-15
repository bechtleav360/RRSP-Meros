import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectGoalEntity, ProjectServiceEntity } from "../Meros.Planning.PSC";

export default function ProjectService(p: { ctx: TypeContext<ProjectServiceEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.parent)} />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />
      <AutoLine ctx={ctx.subCtx(s => s.owner)} />
      <AutoLine ctx={ctx.subCtx(s => s.estimation)} />
      <AutoLine ctx={ctx.subCtx(s => s.otherInformation)} />
    </div>
  );
}
