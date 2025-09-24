import React from "react";
import { AutoLine, EntityRepeater, EntityTable, EntityTabRepeater, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioGlobalConfigurationEntity } from "../Meros.PortfolioExt";

export default function PortfolioGlobalConfiguration(p: { ctx: TypeContext<PortfolioGlobalConfigurationEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <EntityTable ctx={ctx.subCtx(c => c.directingGroupMembers)} avoidFieldSet="h5" />
        </div>
      </div>

      <EntityTabRepeater ctx={ctx.subCtx(c => c.evaluationDimensions)} avoidFieldSet="h5" getComponent={(dctx => <div>

        <div className="row">
          <div className="col-sm-6">
            <AutoLine ctx={dctx.subCtx(a => a.name)} />
          </div>
          <div className="col-sm-2">
            <AutoLine ctx={dctx.subCtx(a => a.weight)} />
          </div>
        </div>

        <AutoLine ctx={dctx.subCtx(a => a.description)} />
        <EntityTable ctx={dctx.subCtx(c => c.evaluationCriterias)} view avoidFieldSet="lead" columns={[
          {
            property: a => a.subCategory,
          },
          {
            property: a => a.name,
          },
          {
            property: a => a.weight,
          },
          {
            property: a => a.reverse,
          }
        ]} />
      </div>)} />


     
    </div>
  );
}

