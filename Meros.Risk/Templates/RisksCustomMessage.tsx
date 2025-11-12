import React from "react";
import { Lite, JavascriptMessage } from "@framework/Signum.Entities";
import { Finder } from "../../../Framework/Signum/React/Finder";
import { useAPI } from "../../../Framework/Signum/React/Hooks";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";
import { RiskEntity, RiskMessage } from "../Meros.Risk";


export default function RisksCustomMessage(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  return <span className="text-muted">{RiskMessage.OpenRisks.niceToString()}</span>;
}

export function ActiveRisksCounter(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  const totalRisks = useAPI(() => Finder.getQueryValue(
    RiskEntity,
    [
      { token: RiskEntity.token(e => e.domain), value: p.project }
    ],
  ), [p.project]);

  const completeRisks = useAPI(() => Finder.getQueryValue(
    RiskEntity,
    [
      { token: RiskEntity.token(e => e.domain), value: p.project },
      { token: RiskEntity.token(e => e.entity.status), value: "Active" }
    ],
  ), [p.project]);

  return <>{completeRisks ?? "…"}/{totalRisks ?? "…"}</>;
}
