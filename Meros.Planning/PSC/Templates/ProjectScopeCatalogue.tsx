import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { PSCMessage, ProjectGoalEntity } from "../Meros.Planning.PSC";
import ProjectGoals from "./ProjectGoal";
import { toLite } from "@framework/Signum.Entities";
import { PSCModal } from "./PSCModal";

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
    </fieldset>
  );
}


