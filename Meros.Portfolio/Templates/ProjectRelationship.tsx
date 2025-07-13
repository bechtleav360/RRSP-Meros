import React from "react";
import { AutoLine, EntityLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PlannedCapacityEntity, ProjectInitiationRequestEntity, ProjectRelationshipEntity } from "../Meros.Portfolio";

export default function ProjectRelationship(p: { ctx: TypeContext<ProjectRelationshipEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.project)} readOnly />
        </div>
        <div className="col-sm-4">
          <EntityLine ctx={ctx.subCtx(a => a.relatedProject)} findOptions={{
            queryName: ProjectInitiationRequestEntity,
            filterOptions: [
              { token: ProjectInitiationRequestEntity.token(a => a.entity), operation: 'DistinctTo', value: ctx.value.project, frozen: true }
            ]
          }} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.type)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
    </div>
  );
}
