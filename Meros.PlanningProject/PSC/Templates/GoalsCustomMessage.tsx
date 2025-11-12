import React from "react";
import { GoalEntity, AssumptionEntity, PSCMessage } from "../Meros.PlanningProject.PSC";
import { renderBorderedHtml } from "../PSCClient";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { Finder } from "../../../../Framework/Signum/React/Finder";
import { JavascriptMessage, Lite } from "../../../../Framework/Signum/React/Signum.Entities";
import { useAPI } from "../../../../Framework/Signum/React/Hooks";

export default function GoalsCustomMessage(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  return <span className="text-muted">{PSCMessage.AccomplishedGoals.niceToString()}</span>;
}
export function ActiveGoalsCounter(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  const count = useAPI(() => Finder.getQueryValue(
    GoalEntity,
    [
      { token: GoalEntity.token(e => e.domain), value: p.project }
    ],
  ), [p.project]);

  const completeGoals = useAPI(() => Finder.getQueryValue(
    GoalEntity,
    [
      { token: GoalEntity.token(e => e.domain), value: p.project },
      { token: GoalEntity.token(e => e.entity.progress), value: 1 }  
    ],
  ), [p.project]);

  return <>{completeGoals ?? "…"}/{count ?? "…"}</>;
}
