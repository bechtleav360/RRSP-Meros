import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { PSCMessage, ProjectAssumptionEntity, ProjectConstrainEntity, ProjectGoalEntity, ProjectRequirementEntity, ProjectServiceEntity } from "../Meros.Planning.PSC";
import ProjectGoals from "./ProjectGoal";
import { toLite } from "@framework/Signum.Entities";
import { PSCModal } from "./PSCModal";
import ProjectRequirements from "./ProjectRequirement";
import ProjectAssumptions from "./ProjectAssumption";
import ProjectConstrains from "./ProjectConstrain";
import ProjectServices from "./ProjectService";

export function ProjectScopeCatalogue(p: { ctx: TypeContext<ProjectEntity> }) {
  return (
    <fieldset>
      <legend>{PSCMessage.ProjectScopeCatalogue.niceToString()}</legend>
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectGoalEntity, filterOptions: [{ token: ProjectGoalEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        onExplore={svc => PSCModal.show(ProjectGoalEntity.nicePluralName(), <ProjectGoals project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectRequirementEntity, filterOptions: [{ token: ProjectRequirementEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        onExplore={svc => PSCModal.show(ProjectRequirementEntity.nicePluralName(), <ProjectRequirements project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectAssumptionEntity, filterOptions: [{ token: ProjectAssumptionEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        onExplore={svc => PSCModal.show(ProjectAssumptionEntity.nicePluralName(), <ProjectAssumptions project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectConstrainEntity, filterOptions: [{ token: ProjectConstrainEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        onExplore={svc => PSCModal.show(ProjectConstrainEntity.nicePluralName(), <ProjectConstrains project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />
      <SearchValueLine ctx={p.ctx}
        findOptions={{ queryName: ProjectServiceEntity, filterOptions: [{ token: ProjectServiceEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        findButton={false}
        isLink
        onExplore={svc => PSCModal.show(ProjectServiceEntity.nicePluralName(), <ProjectServices project={toLite(p.ctx.value)} />)
          .then(() => Promise.resolve(true))}
      />

    </fieldset>
  );
}


