import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { PSCImportModel } from "../Meros.PlanningProject.PSC";

export default function PSCImport(p: { ctx: TypeContext<PSCImportModel> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.domain)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.updateExistingRecords)} />
      <AutoLine ctx={ctx.subCtx(s => s.file)} />
    </div>
  );
}
