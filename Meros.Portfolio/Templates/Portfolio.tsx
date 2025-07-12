import React from "react";
import { AutoLine, EntityDetail, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioEntity, ProjectInitiationRequestEntity } from "../Meros.Portfolio";
import { ProjectRiskMixin } from "../../Meros.Risk/Meros.Risk";
import PortfolioRiskManagement from "./PortfolioRiskManagement";
import { Tabs, Tab } from 'react-bootstrap';
import { FrameMessage } from "@framework/Signum.Entities";
import { addAdditionalTabs } from "../../../Framework/Signum/React/Frames/WidgetEmbedded";
import { SearchControl } from "@framework/Search";

export default function Portfolio(p: { ctx: TypeContext<PortfolioEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <Tabs id="appTabs" defaultActiveKey={"main"} >
        <Tab eventKey="main" title={FrameMessage.Main.niceToString()} >
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.name)} />
            </div>
            <div className="col-sm-3">
              <AutoLine ctx={ctx.subCtx(a => a.responsible)} />
            </div>
            <div className="col-sm-3">
              <AutoLine ctx={ctx.subCtx(a => a.averageDailyRate)} />
            </div>
          </div>
          <SearchControl findOptions={{
            queryName: ProjectInitiationRequestEntity,
            filterOptions: [
              { token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: ctx.value }
            ],
            columnOptions: [
              { token: ProjectInitiationRequestEntity.token(a => a.projectTitle) },
              { token: ProjectInitiationRequestEntity.token(a => a.totalScore) },
              { token: ProjectInitiationRequestEntity.token(a => a.project) },
            ]
          }} />
        </Tab>
        <Tab eventKey="risk" title={ctx.subCtx(ProjectRiskMixin).niceName(p => p.riskManagement)}>
          <EntityDetail ctx={ctx.subCtx(ProjectRiskMixin).subCtx(p => p.riskManagement)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()}
            getComponent={rctx => {
              return (
                <div style={{ overflowX: 'hidden' }}>
                  <div className="row">
                    <div className="col-sm-6">
                      <AutoLine ctx={rctx.subCtx(a => a.riskManager)} />
                      <AutoLine ctx={rctx.subCtx(a => a.projectOverallValue)} />
                    </div>
                    <div className="col-sm-6">
                      <AutoLine ctx={rctx.subCtx(a => a.riskCategoryTable)} mandatory />
                      <AutoLine ctx={rctx.subCtx(a => a.chanceCategoryTable)} mandatory />
                    </div>
                  </div>
                </div>
              );
            }}
          />

          {!ctx.value.isNew && <PortfolioRiskManagement portfoli={ctx.value} />}

        </Tab>
        <Tab eventKey="steering" title={PortfolioEntity.nicePropertyName(a => a.steeringCommittee)} >
          <EntityTable ctx={ctx.subCtx(a => a.steeringCommittee)} />
        </Tab>
        {addAdditionalTabs(p.ctx.frame)}
      </Tabs>

    </div>
  );
}
