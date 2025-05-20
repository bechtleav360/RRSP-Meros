import React from "react";
import { AutoLine, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { FunnelEntryEntity } from "../Meros.Portfolio";
import { SearchControl } from "../../../Framework/Signum/React/Search";
import { ExternalProjectMemberEntity } from "../../Meros.Project/Meros.Project";
import { MeetingProtocolEntity } from "../../Meros.Protocol/Meros.Protocol";

export default function FunnelEntry(p: { ctx: TypeContext<FunnelEntryEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.name)} />
          <AutoLine ctx={ctx.subCtx(a => a.status)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.customer)} />
          <AutoLine ctx={ctx.subCtx(a => a.riskAssessment)} />
        </div>
      </div>

      {!ctx.value.isNew && <SearchControl showTitle={'h5'} findOptions={{
        queryName: MeetingProtocolEntity,
        filterOptions: [{ token: MeetingProtocolEntity.token(m => m.project), value: ctx.value }]
      }} />}

      {!ctx.value.isNew && <SearchControl showTitle={'h5'} findOptions={{
        queryName: ExternalProjectMemberEntity,
        filterOptions: [{ token: ExternalProjectMemberEntity.token(m => m.project), value: ctx.value }]
      }} />}
    </div>
  );
}
