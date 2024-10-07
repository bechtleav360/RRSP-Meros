import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectWorkPackageEntity } from "../Meros.Planning.WorkPackage";
import { renderBorderedHtml } from "../../PSC/PSCClient";

export default function ProjectWorkPackage(p: { ctx: TypeContext<ProjectWorkPackageEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.parent)} />
          <AutoLine ctx={ctx.subCtx(s => s.title)} />
          <AutoLine ctx={ctx.subCtx(s => s.assignedTo)} />
          <AutoLine ctx={ctx.subCtx(s => s.sprintNumber)} />
          <AutoLine ctx={ctx.subCtx(s => s.weekNumber)} />
          <AutoLine ctx={ctx.subCtx(s => s.generatedFile)} />
          <AutoLine ctx={ctx.subCtx(s => s.attachments)} />
          <AutoLine ctx={ctx.subCtx(s => s.prerequisites)} />
          <AutoLine ctx={ctx.subCtx(s => s.risks)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.type)} />
          <AutoLine ctx={ctx.subCtx(s => s.minimumEffort)} />
          <AutoLine ctx={ctx.subCtx(s => s.riskDrivenEffort)} />
          <AutoLine ctx={ctx.subCtx(s => s.plannedEffort)} />
          <AutoLine ctx={ctx.subCtx(s => s.progress)} />
          <AutoLine ctx={ctx.subCtx(s => s.status)} />
          <AutoLine ctx={ctx.subCtx(s => s.requirements)} />
          <AutoLine ctx={ctx.subCtx(s => s.deliverables)} />
        </div>
      </div>
      {renderBorderedHtml(ctx.subCtx(g => g.description), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(g => g.purpose), () => null, { minHeight: 52 })}
    </div>
  );
}
