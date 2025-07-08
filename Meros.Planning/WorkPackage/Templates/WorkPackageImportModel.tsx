import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { WorkPackageImportModel } from "../Meros.Planning.WorkPackage";

export default function WorkPackageImport(p: { ctx: TypeContext<WorkPackageImportModel> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.projectPlan)} readOnly />
      <AutoLine ctx={ctx.subCtx(s => s.file)} />
    </div>
  );
}
