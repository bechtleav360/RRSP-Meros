import React from "react";
import { AutoLine, EntityLine, EntityTable, EnumLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { FunnelEntryEntity } from "../Meros.Portfolio";
import { SearchControl, SearchValueLine } from "../../../Framework/Signum/React/Search";
import { ExternalProjectMemberEntity, ProjectProgressType } from "../../Meros.Project/Meros.Project";
import { MeetingProtocolEntity, ProtocolPointEntity } from "../../Meros.Protocol/Meros.Protocol";
import { ColorCircle } from "../../Meros.ProjectStatusReport/ProjectStatusReportClient";

export default function FunnelEntry(p: { ctx: TypeContext<FunnelEntryEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const ctxLbl = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns:4 });
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.name)} />
          <AutoLine ctx={ctx.subCtx(a => a.customer)} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(a => a.status)} />
          <EnumLine ctx={ctx.subCtx(a => a.riskAssessment)} onRenderDropDownListItem={op => <ColorCircle status={op.value as ProjectProgressType | undefined} />} />
        </div>
        <div className="col-sm-2">
        </div>
      </div>

      <div className="row mt-2">
        <div className="col-sm-4">
          {!ctx.value.isNew && <SearchValueLine ctx={ctxLbl} create findOptions={{
            queryName: MeetingProtocolEntity,
            filterOptions: [{ token: MeetingProtocolEntity.token(m => m.project), value: ctx.value }]
          }} />}
        </div>
        <div className="col-sm-4">
          {!ctx.value.isNew && <SearchValueLine ctx={ctxLbl} create findOptions={{
            queryName: ProtocolPointEntity,
            filterOptions: [
              { token: ProtocolPointEntity.token(m => m.project), value: ctx.value },
              { token: ProtocolPointEntity.token(m => m.meetingProtocol).hasValue(), operation: 'DistinctTo', value: true },
            ]
          }} />}
        </div>
        <div className="col-sm-4">
          {!ctx.value.isNew && <SearchValueLine ctx={ctxLbl.subCtx({ labelColumns: 6 })} create findOptions={{
            queryName: ExternalProjectMemberEntity,
            filterOptions: [{ token: ExternalProjectMemberEntity.token(m => m.project), value: ctx.value }]
          }} />}
        </div>
      </div>

    </div>
  );
}
