import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectGoalEntity, ServiceTemplateEntity } from "../Meros.Planning.PSC";
import { renderBorderedHtml } from "../PSCClient";

export default function ServiceTemplate(p: { ctx: TypeContext<ServiceTemplateEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.parent)} />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.estimation)} />
      {renderBorderedHtml(ctx.subCtx(s => s.description), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(s => s.otherInformation), () => null, { minHeight: 52 })}
    </div>
  );
}
