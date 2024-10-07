import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { WPSyncConfigurationEntity } from "../Meros.Planning.WorkPackage";

export default function WPSyncConfiguration(p: { ctx: TypeContext<WPSyncConfigurationEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns:4 });
  return (
    <div className="row">
      <div className="col-sm-6">
        <AutoLine ctx={ctx.subCtx(s => s.project)} />
        <AutoLine ctx={ctx.subCtx(s => s.jIRA)} />
      </div>
      <div className="col-sm-6">
        <AutoLine ctx={ctx.subCtx(s => s.tFS)} />
      </div>
    </div>
  );
}
