import React from "react";
import {  ProtocolMessage, ProtocolPointEntity } from "../Meros.Protocol";
import { JavascriptMessage, Lite } from "@framework/Signum.Entities";
import { Finder } from "../../../Framework/Signum/React/Finder";
import { useAPI } from "../../../Framework/Signum/React/Hooks";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";

export default function ProtocolCustomMessage(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  return <span className="text-muted">{ProtocolMessage.OpenProtocolPoints.niceToString()}</span>;
}
export function ActiveProtocolCounter(p: { project: Lite<ProjectEntity>, completed: number | undefined }): React.JSX.Element {
  const count = useAPI(() => Finder.getQueryValue(
    ProtocolPointEntity,
    [
      { token: ProtocolPointEntity.token(e => e.domain), value: p.project }
    ],
  ), [p.project]);

  return <>{p.completed ?? "…"}/{count ?? "…"}</>;
}
