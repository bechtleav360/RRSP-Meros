import React from "react";
import { AutoLine, EntityTable, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { WorkPackageMessage, WorkPackageSyncModel } from "../Meros.Planning.WorkPackage";

export default function WorkPackageSync(p: { ctx: TypeContext<WorkPackageSyncModel> }): React.JSX.Element {
  return (
    <div>
      <h5>{WorkPackageMessage.TheseWorkPackagesAreUpdatedBothInAgile360And0PleaseSelectTheSyncSource.niceToString(p.ctx.value.syncType)}</h5>
      <EntityTable ctx={p.ctx.subCtx(m => m.conflicts)} columns={[
        {
          property: s => s.workPackage,
          template: (ectx) => <AutoLine ctx={ectx.subCtx(s => s.workPackage)} readOnly />,
          headerHtmlAttributes: { style: { width: "30%" } },
        },
        {
          property: s => s.wPUpdatedOn,
          template: (ectx) => <AutoLine ctx={ectx.subCtx(s => s.wPUpdatedOn)} readOnly />,
          headerHtmlAttributes: { style: { width: "20%" } },
        },
        {
          property: s => s.issueKey,
          template: (ectx) => <AutoLine ctx={ectx.subCtx(s => s.issueKey)} readOnly />,
          headerHtmlAttributes: { style: { width: "20%" } },
        },
        {
          property: s => s.issueUpdatedOn,
          template: (ectx) => <AutoLine ctx={ectx.subCtx(s => s.issueUpdatedOn)} readOnly />,
          headerHtmlAttributes: { style: { width: "20%" } },
        },
        {
          property: s => s.source,
          template: (ectx) => <AutoLine ctx={ectx.subCtx(s => s.source)} />,
          headerHtmlAttributes: { style: { width: "10%" } },
        }
      ]} />
    </div>
  );
}
