import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectRequirementEntity } from "../Meros.Planning.PSC";
import { renderBorderedHtml } from "../PSCClient";

export default function ProjectRequirement(p: { ctx: TypeContext<ProjectRequirementEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.creationDate)} />
      <AutoLine ctx={ctx.subCtx(s => s.inOut)} />
      <AutoLine ctx={ctx.subCtx(s => s.source)} />
      <AutoLine ctx={ctx.subCtx(s => s.type)} />
      <AutoLine ctx={ctx.subCtx(s => s.priority)} />
      <AutoLine ctx={ctx.subCtx(s => s.status)} />
      <AutoLine ctx={ctx.subCtx(s => s.parent)} />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.targetGoals)} />
      <AutoLine ctx={ctx.subCtx(s => s.estimation)} />
      <AutoLine ctx={ctx.subCtx(s => s.order)} />
      {renderBorderedHtml(ctx.subCtx(s => s.description), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(s => s.acceptanceCriteria), () => null, { minHeight: 52 })}
      <AutoLine ctx={ctx.subCtx(s => s.dependencies)} />
    </div>
  );
}
