import React from "react";
import { Lite, JavascriptMessage } from "@framework/Signum.Entities";
import { Finder } from "../../../Framework/Signum/React/Finder";
import { useAPI } from "../../../Framework/Signum/React/Hooks";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";
import { MilestoneEntity, ProtocolMessage } from "../Meros.Protocol";

export default function MilestoneCustomMessage(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  return <span className="text-muted">{ProtocolMessage.Milestone.niceToString()}</span>;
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

