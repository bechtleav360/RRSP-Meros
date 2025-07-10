import React from "react";
import { EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioGlobalConfigurationEntity } from "../Meros.Portfolio";

export default function PortfolioGlobalConfiguration(p: { ctx: TypeContext<PortfolioGlobalConfigurationEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <EntityTable ctx={ctx.subCtx(c => c.directingGroupMembers)} />
    </div>
  );
}

