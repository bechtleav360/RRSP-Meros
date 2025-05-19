import React from "react";
import { AutoLine, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioEntity, PotentialProjectEntity } from "../Meros.Portfolio";

export default function Portfolio(p: { ctx: TypeContext<PortfolioEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.responsible)} />
        </div>
      </div>
      <EntityTable ctx={ctx.subCtx(a => a.projects)}
        columns={[
          {
            property: a => a.project,
            template: ectx => <EntityLine ctx={ectx.subCtx(a => a.project)} create={false} />,
            headerHtmlAttributes: { style: { width: '30%' } }
          },
          {
            property: a => a.priority,
            template: ectx => <AutoLine ctx={ectx.subCtx(a => a.priority)} />,
            headerHtmlAttributes: { style: { width: '15%' } }
          },
          {
            property: a => a.category,
            template: ectx => <EntityLine ctx={ectx.subCtx(a => a.category)} create={false} />,
            headerHtmlAttributes: { style: { width: '25%' } }
          },
          {
            property: a => a.value,
            template: ectx => <AutoLine ctx={ectx.subCtx(a => a.value)} />,
            headerHtmlAttributes: { style: { width: '15%' } }
          },
          {
            property: a => a.complexity,
            template: ectx => <AutoLine ctx={ectx.subCtx(a => a.complexity)} />,
            headerHtmlAttributes: { style: { width: '15%' } }
          },
        ]}

      />
    </div>
  );
}
