import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectDeliverableEntity } from "../Meros.Planning.PSC";
import { renderBorderedHtml } from "../PSCClient";

export default function ProjectDeliverable(p: { ctx: TypeContext<ProjectDeliverableEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.parent)} />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.owner)} />
      {renderBorderedHtml(ctx.subCtx(s => s.description), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(s => s.otherInformation), () => null, { minHeight: 52 })}
    </div>
  );
}
