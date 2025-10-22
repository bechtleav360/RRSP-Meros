import React from "react";
import { Lite, JavascriptMessage } from "@framework/Signum.Entities";
import { Finder } from "../../../Framework/Signum/React/Finder";
import { useAPI } from "../../../Framework/Signum/React/Hooks";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";
import { MilestoneEntity } from "../Meros.Protocol";

export default function MilestoneCustomMessage(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  //const project = p.project;

  //const milestones = useAPI(() => Finder.getQueryValue(
  //  MilestoneEntity,
  //  [
  //    { token: MilestoneEntity.token(g => g.domain), value: project },
  //  ]
  //), [project]);

  //if (milestones === undefined)
  //  return <div>{JavascriptMessage.loading.niceToString()}</div>;

  //const count = milestones;

  return <span className="text-muted">Milestone</span>;
}
export function ActiveMilestoneCounter(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  const totalMilestones = useAPI(() => Finder.getQueryValue(
    MilestoneEntity,
    [
      { token: MilestoneEntity.token(e => e.domain), value: p.project }
    ],
  ), [p.project]);

  return <>{`${totalMilestones ?? 0}`}</>;
}

