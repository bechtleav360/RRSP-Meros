import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectGoalEntity, ServiceTemplateEntity } from "../Meros.Planning.PSC";

export default function ServiceTemplate(p: { ctx: TypeContext<ServiceTemplateEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.parent)} />
      <AutoLine ctx={ctx.subCtx(s => s.title)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />
      <AutoLine ctx={ctx.subCtx(s => s.estimation)} />
      <AutoLine ctx={ctx.subCtx(s => s.otherInformation)} />
    </div>
  );
}
