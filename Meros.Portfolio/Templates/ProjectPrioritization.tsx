import React from "react";
import { AutoLine, EntityStrip, TypeContext } from "../../../Framework/Signum/React/Lines";
import { ProjectInitiationRequestEntity, ProjectPrioritizationEntity } from "../Meros.Portfolio";
import { PortfolioComponents } from "./Portfolio";

export default function ProjectPrioritization(p: { ctx: TypeContext<ProjectPrioritizationEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.portfolio)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.state)} readOnly />
        </div>
      </div>
      <EntityStrip ctx={ctx.subCtx(a => a.projects)} vertical remove={false} create={false}
        findOptions={{
          queryName: ProjectInitiationRequestEntity,
          filterOptions: [
            { token: ProjectInitiationRequestEntity.token(p => p.portfolio), value: ctx.value.portfolio, frozen: true },
          ]
        }}
      />

      <PortfolioComponents portfolio={p.ctx.value.portfolio} />
    </div>
  );
}
