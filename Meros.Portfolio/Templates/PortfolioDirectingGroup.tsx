import React from "react";
import { AutoLine, EntityLine, EntityTable, EnumLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { FunnelEntryEntity, PortfolioDirectingGroupEntity } from "../Meros.Portfolio";
import { SearchControl, SearchValue, SearchValueLine } from "../../../Framework/Signum/React/Search";
import { ExternalProjectMemberEntity, ProjectProgressType } from "../../Meros.Project/Meros.Project";
import { StakeholderEntity, StakeholderMessage } from "../../Meros.Stakeholder/Meros.Stakeholder";
import { MeetingProtocolEntity, ProtocolPointEntity } from "../../Meros.Protocol/Meros.Protocol";
import { ColorCircle } from "../../Meros.ProjectStatusReport/ProjectStatusReportClient";
import { CellContext, StakeholderMap } from '../../Meros.Stakeholder/Templates/StakeholderMap'
import { useVersion } from "../../../Framework/Signum/React/Hooks";
export default function PortfolioDirectingGroup(p: { ctx: TypeContext<PortfolioDirectingGroupEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <EntityTable ctx={ctx.subCtx(c => c.members)} />
    </div>
  );
}

