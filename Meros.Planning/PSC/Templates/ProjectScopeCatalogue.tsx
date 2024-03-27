import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchControlLoaded, SearchValueController, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { PSCMessage, ProjectAssumptionEntity, ProjectConstrainEntity, ProjectDeliverableEntity, ProjectGoalEntity, ProjectRequirementEntity, ProjectServiceEntity, ServiceTemplateEntity } from "../Meros.Planning.PSC";
import ProjectGoals from "./ProjectGoals";
import { toLite } from "@framework/Signum.Entities";
import { Finder } from "@framework/Finder";
import { Navigator } from "@framework/Navigator";
import { PSCModal } from "./PSCModal";
import ProjectRequirements from "./ProjectRequirements";
import ProjectAssumptions from "./ProjectAssumptions";
import ProjectConstrains from "./ProjectConstrains";
import { ProjectServices } from "./ProjectServices";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ServiceTemplates } from "./ServiceTemplates";
import { PSCClient } from "../PSCClient";
import ProjectDeliverables from "./ProjectDeliverables";

export function ProjectScopeCatalogue(p: { ctx: TypeContext<ProjectEntity> }) {
  return (
    <fieldset>
      <legend>{PSCMessage.ProjectScopeCatalogue.niceToString()}</legend>
      {Navigator.isCreable(ServiceTemplateEntity, { customComponent: true, isEmbedded: true }) && <button className='btn btn-sm btn-outline-secondary' onClick={e => {
        e.preventDefault();
        PSCModal.show(ServiceTemplateEntity.nicePluralName(), <ServiceTemplates />)
      }}>{ServiceTemplateEntity.nicePluralName()}</button>}
      <button className='btn btn-sm btn-outline-secondary ms-2' onClick={e => {
        e.preventDefault();
        PSCClient.API.exportPSCToExcel(toLite(p.ctx.value));
      }}>{PSCMessage.ExportToExcel.niceToString()}</button>

      {Navigator.isViewable(ProjectGoalEntity) && < SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectGoalEntity, filterOptions: [{ token: ProjectGoalEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        isLink
        onExplore={svc => PSCModal.show(ProjectGoalEntity.nicePluralName(), <ProjectGoals project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />}
      {Navigator.isViewable(ProjectRequirementEntity) && <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectRequirementEntity, filterOptions: [{ token: ProjectRequirementEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        isLink
        onExplore={svc => PSCModal.show(ProjectRequirementEntity.nicePluralName(), <ProjectRequirements project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />}
      {Navigator.isViewable(ProjectAssumptionEntity) && <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectAssumptionEntity, filterOptions: [{ token: ProjectAssumptionEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        isLink
        onExplore={svc => PSCModal.show(ProjectAssumptionEntity.nicePluralName(), <ProjectAssumptions project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />}
      {Navigator.isViewable(ProjectConstrainEntity) && <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectConstrainEntity, filterOptions: [{ token: ProjectConstrainEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        isLink
        onExplore={svc => PSCModal.show(ProjectConstrainEntity.nicePluralName(), <ProjectConstrains project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />}
      {Navigator.isViewable(ProjectServiceEntity) && <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectServiceEntity, filterOptions: [{ token: ProjectServiceEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        isLink
        onExplore={svc => PSCModal.show(ProjectServiceEntity.nicePluralName(), <ProjectServices project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />}
      {Navigator.isViewable(ProjectDeliverableEntity) && <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectDeliverableEntity, filterOptions: [{ token: ProjectDeliverableEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        isLink
        onExplore={svc => PSCModal.show(ProjectDeliverableEntity.nicePluralName(), <ProjectDeliverables project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />}
    </fieldset>
  );
}


