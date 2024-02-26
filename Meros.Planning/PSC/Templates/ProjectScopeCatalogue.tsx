import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchControlLoaded, SearchValueController, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { PSCMessage, ProjectAssumptionEntity, ProjectConstrainEntity, ProjectDeliverableEntity, ProjectGoalEntity, ProjectRequirementEntity, ProjectServiceEntity, ServiceTemplateEntity } from "../Meros.Planning.PSC";
import ProjectGoals from "./ProjectGoals";
import { toLite } from "@framework/Signum.Entities";
import * as Finder from "@framework/Finder";
import * as Navigator from "@framework/Navigator";
import { PSCModal } from "./PSCModal";
import ProjectRequirements from "./ProjectRequirements";
import ProjectAssumptions from "./ProjectAssumptions";
import ProjectConstrains from "./ProjectConstrains";
import { ProjectServices } from "./ProjectServices";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ServiceTemplates } from "./ServiceTemplates";
import { API } from "../PSCClient";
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
        API.exportPSCToExcel(toLite(p.ctx.value));
      }}>{PSCMessage.ExportToExcel.niceToString()}</button>

      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectGoalEntity, filterOptions: [{ token: ProjectGoalEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        extraButtons={sc => [OpenModalButton(sc, ProjectGoalEntity.nicePluralName(), <ProjectGoals project={toLite(p.ctx.value)} />)]}
        onExplore={svc => PSCModal.show(ProjectGoalEntity.nicePluralName(), <ProjectGoals project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectRequirementEntity, filterOptions: [{ token: ProjectRequirementEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        extraButtons={sc => [OpenModalButton(sc, ProjectRequirementEntity.nicePluralName(), <ProjectRequirements project={toLite(p.ctx.value)} />)]}
        onExplore={svc => PSCModal.show(ProjectRequirementEntity.nicePluralName(), <ProjectRequirements project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectAssumptionEntity, filterOptions: [{ token: ProjectAssumptionEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        extraButtons={sc => [OpenModalButton(sc, ProjectAssumptionEntity.nicePluralName(), <ProjectAssumptions project={toLite(p.ctx.value)} />)]}
        onExplore={svc => PSCModal.show(ProjectAssumptionEntity.nicePluralName(), <ProjectAssumptions project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectConstrainEntity, filterOptions: [{ token: ProjectConstrainEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        extraButtons={sc => [OpenModalButton(sc, ProjectConstrainEntity.nicePluralName(), <ProjectConstrains project={toLite(p.ctx.value)} />)]}
        onExplore={svc => PSCModal.show(ProjectConstrainEntity.nicePluralName(), <ProjectConstrains project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectServiceEntity, filterOptions: [{ token: ProjectServiceEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        extraButtons={sc => [OpenModalButton(sc, ProjectServiceEntity.nicePluralName(), <ProjectServices project={toLite(p.ctx.value)} />)]}
        onExplore={svc => PSCModal.show(ProjectServiceEntity.nicePluralName(), <ProjectServices project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectDeliverableEntity, filterOptions: [{ token: ProjectDeliverableEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        extraButtons={sc => [OpenModalButton(sc, ProjectDeliverableEntity.nicePluralName(), <ProjectDeliverables project={toLite(p.ctx.value)} />)]}
        onExplore={svc => PSCModal.show(ProjectDeliverableEntity.nicePluralName(), <ProjectDeliverables project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
    </fieldset>
  );
}

function OpenModalButton(sc: SearchValueController, name: string, modalComponent: React.ReactElement) {
  return (<a key={name} className='ms-1' href="#" title={name}
    onClick={e => {
      e.preventDefault();
      PSCModal.show(name, modalComponent).then(a => sc.refreshValue());
    }}><FontAwesomeIcon icon='ellipsis' /></a>
  );
}

