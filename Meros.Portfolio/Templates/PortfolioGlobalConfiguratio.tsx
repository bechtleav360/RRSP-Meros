import React from "react";
import { EntityRepeater, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioGlobalConfigurationEntity } from "../Meros.Portfolio";

export default function PortfolioGlobalConfiguration(p: { ctx: TypeContext<PortfolioGlobalConfigurationEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <EntityTable ctx={ctx.subCtx(c => c.directingGroupMembers)} />

      <EntityRepeater ctx={ctx.subCtx(c => c.evaluationDimensions)} getComponent={(dctx => <div>
        <EntityTable ctx={dctx.subCtx(c => c.evaluationCriterias)} columns={[
          {
            property: a => a.name,
          },
          {
            property: a => a.subCategory,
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

