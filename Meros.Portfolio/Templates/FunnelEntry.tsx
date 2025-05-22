import React from "react";
import { AutoLine, EntityLine, EntityTable, EnumLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { FunnelEntryEntity } from "../Meros.Portfolio";
import { SearchControl, SearchValue, SearchValueLine } from "../../../Framework/Signum/React/Search";
import { ExternalProjectMemberEntity, ProjectProgressType } from "../../Meros.Project/Meros.Project";
import { StakeholderEntity, StakeholderMessage } from "../../Meros.Stakeholder/Meros.Stakeholder";
import { MeetingProtocolEntity, ProtocolPointEntity } from "../../Meros.Protocol/Meros.Protocol";
import { ColorCircle } from "../../Meros.ProjectStatusReport/ProjectStatusReportClient";
import { CellContext, StakeholderMap } from '../../Meros.Stakeholder/Templates/StakeholderMap'
import { useVersion } from "../../../Framework/Signum/React/Hooks";
export default function FunnelEntry(p: { ctx: TypeContext<FunnelEntryEntity> }): React.JSX.Element {

  const [version, updateVersion] = useVersion();


  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const ctxLbl = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns:4 });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.name)} />
          <AutoLine ctx={ctx.subCtx(a => a.customer)} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(a => a.status)} />
          <EnumLine ctx={ctx.subCtx(a => a.riskAssessment)} onRenderDropDownListItem={op => <div className='d-flex' style={{ marginTop:2 }}><ColorCircle status={op.value as ProjectProgressType | undefined} /></div>} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(a => a.priority)} />
          {!ctx.value.isNew && <SearchValueLine ctx={ctx} create findOptions={{
            queryName: ExternalProjectMemberEntity,
            filterOptions: [{ token: ExternalProjectMemberEntity.token(m => m.project), value: ctx.value }]
          }} />}
        </div>
        <div className="col-sm-2">
          {!ctx.value.isNew && <SearchValueLine ctx={ctx} create findOptions={{
            queryName: MeetingProtocolEntity,
            filterOptions: [{ token: MeetingProtocolEntity.token(m => m.project), value: ctx.value }]
          }} />}
          {!ctx.value.isNew && <SearchValueLine ctx={ctx} create findOptions={{
            queryName: ProtocolPointEntity,
            filterOptions: [
              { token: ProtocolPointEntity.token(m => m.project), value: ctx.value },
              { token: ProtocolPointEntity.token(m => m.meetingProtocol).hasValue(), operation: 'DistinctTo', value: true },
            ]
          }} />}
        </div>
      </div>

      {!ctx.value.isNew && <div className='mt-3'>
        <SearchControl
          showTitle="h5"
          hideFullScreenButton
          create
          findOptions={{
            queryName: StakeholderEntity,
            filterOptions: [{ token: StakeholderEntity.token(a => a.project), value: ctx.value, frozen: true },]
          }}
          onSearch={() => updateVersion()}
        />
        <br />
        <div className="row">
          <div className="col-xl-6 text-center">
            <h3>{StakeholderMessage.PositiveStakeholders.niceToString()}</h3>
            <StakeholderMap isNegative={false} cellContent={cc => renderCell(cc, false)} />
          </div>
          <div className="col-xl-6 text-center">
            <h3>{StakeholderMessage.NegativeStakeholders.niceToString()}</h3>
            <StakeholderMap isNegative={true} cellContent={cc => renderCell(cc, true)} />
          </div>
        </div>
      </div>}

    </div>
  );

  function renderCell(cc: CellContext, isNegative: boolean): React.ReactElement<any, string | React.JSXElementConstructor<any>> {
    return <SearchValue findOptions={{
      queryName: StakeholderEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: StakeholderEntity.token(a => a.project), value: ctx.value},
        { token: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower), value: cc.influence },
        { token: StakeholderEntity.token(a => a.degreeOfAffectedness), value: cc.affectedness },
        { token: StakeholderEntity.token(a => a.typeOfAffectedness), value: isNegative ? "Negative" : "Positive" },
      ]
    }}
      isLink
      onRender={(val, controller) => val > 0 ? <div className="sf-pointer rounded-circle" onClick={controller.handleClick} title={StakeholderEntity.nicePluralName()}
        style={{
          textAlign: "center",
          width: "25px",
          height: "25px",
          marginLeft: 'auto',
          marginRight: 'auto',
          border: "1px solid gray",
          backgroundColor: 'mintcream',
        }}><small>{val} </small></div> : undefined} />;
  }
}

