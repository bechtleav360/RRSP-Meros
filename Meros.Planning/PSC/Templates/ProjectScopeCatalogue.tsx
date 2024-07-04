import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchValueLine } from "../../../../Framework/Signum/React/Search";
import {
  PSCMessage, ProjectAssumptionEntity, ProjectChangeRequestEntity, ProjectConstraintEntity, ProjectDeliverableEntity, ProjectGoalEntity, ProjectRequirementEntity,
  ProjectServiceEntity, ServiceTemplateEntity
} from "../Meros.Planning.PSC";
import ProjectGoals from "./ProjectGoals";
import { toLite } from "@framework/Signum.Entities";
import { Navigator } from "@framework/Navigator";
import { PSCModal } from "./PSCModal";
import ProjectRequirements from "./ProjectRequirements";
import ProjectAssumptions from "./ProjectAssumptions";
import ProjectConstrains from "./ProjectConstraints";
import { ProjectServices } from "./ProjectServices";
import { ServiceTemplates } from "./ServiceTemplates";
import { PSCClient } from "../PSCClient";
import ProjectDeliverables from "./ProjectDeliverables";
import ProjectChangeRequests from "./ProjectChangeRequests";

export function ProjectScopeCatalogue(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns:6 })
  return (

  <div className="row">
    <div className="col-sm-6">                  
        <fieldset>
          <legend>{PSCMessage.ProjectScopeCatalogue.niceToString()}</legend>
          {Navigator.isCreable(ServiceTemplateEntity, { customComponent: true, isEmbedded: true }) && <button className='btn btn-sm btn-outline-secondary' onClick={e => {
            e.preventDefault();
            PSCModal.show(ServiceTemplateEntity.nicePluralName(), ref => <ServiceTemplates innerRef={ref} />)
          }}>{ServiceTemplateEntity.nicePluralName()}</button>}
          <button className='btn btn-sm btn-outline-secondary ms-2' onClick={e => {
            e.preventDefault();
            PSCClient.API.exportPSCToExcel(toLite(p.ctx.value));
          }}>{PSCMessage.ExportToExcel.niceToString()}</button>

          {Navigator.isViewable(ProjectGoalEntity) && < SearchValueLine ctx={ctx}
            findOptions={{ queryName: ProjectGoalEntity, filterOptions: [{ token: ProjectGoalEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectGoalEntity.nicePluralName(), ref => <ProjectGoals project={toLite(p.ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectRequirementEntity) && <SearchValueLine ctx={ctx}
            findOptions={{ queryName: ProjectRequirementEntity, filterOptions: [{ token: ProjectRequirementEntity.token(g => g.project), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectRequirementEntity.nicePluralName(), ref => <ProjectRequirements project={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectAssumptionEntity) && <SearchValueLine ctx={ctx}
            findOptions={{ queryName: ProjectAssumptionEntity, filterOptions: [{ token: ProjectAssumptionEntity.token(g => g.project), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectAssumptionEntity.nicePluralName(), ref => <ProjectAssumptions project={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectConstraintEntity) && <SearchValueLine ctx={ctx}
            findOptions={{ queryName: ProjectConstraintEntity, filterOptions: [{ token: ProjectConstraintEntity.token(g => g.project), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectConstraintEntity.nicePluralName(), ref => <ProjectConstrains project={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectServiceEntity) && <SearchValueLine ctx={ctx}
            findOptions={{ queryName: ProjectServiceEntity, filterOptions: [{ token: ProjectServiceEntity.token(g => g.project), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectServiceEntity.nicePluralName(), ref => <ProjectServices project={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectDeliverableEntity) && <SearchValueLine ctx={ctx}
            findOptions={{ queryName: ProjectDeliverableEntity, filterOptions: [{ token: ProjectDeliverableEntity.token(g => g.project), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectDeliverableEntity.nicePluralName(), ref => <ProjectDeliverables project={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectChangeRequestEntity) && <SearchValueLine ctx={ctx}
            findOptions={{ queryName: ProjectChangeRequestEntity, filterOptions: [{ token: ProjectChangeRequestEntity.token(g => g.project), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectChangeRequestEntity.nicePluralName(), ref => <ProjectChangeRequests project={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
        </fieldset>
    </div>
  </div>

  );
}


