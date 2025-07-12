import React from "react";
import { AutoLine, EntityDetail, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PlannedCapacityEntity, PortfolioEntity, PortfolioGoalEntity, PortfolioMessage, ProjectInitiationRequestEntity } from "../Meros.Portfolio";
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
      <Tabs id="appTabs" defaultActiveKey={"overview"} >
        <Tab eventKey="overview" title={PortfolioMessage.Overview.niceToString()} >
          <div className="row">
            <div className="col-sm-8">
              <AutoLine ctx={ctx.subCtx(a => a.name)} />
            </div>
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(a => a.responsible)} />
            </div>
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(a => a.averageDailyRate)} />
            </div>
          </div>
          <AutoLine ctx={ctx.subCtx(a => a.purpose)} />
          <AutoLine ctx={ctx.subCtx(a => a.strategicAlignment)} />
        </Tab>
        <Tab eventKey="scope" title={PortfolioMessage.Scope.niceToString()} >
          <AutoLine ctx={ctx.subCtx(a => a.includedInScope)} />
          <AutoLine ctx={ctx.subCtx(a => a.excludedFromScope)} />
        </Tab>
        <Tab eventKey="objectives" title={PortfolioMessage.ObjectivesAndSuccessCriteria.niceToString()} >
          <SearchControl findOptions={{
            queryName: PortfolioGoalEntity,
            filterOptions: [{ token: PortfolioGoalEntity.token(a => a.portfolio), value: ctx.value, frozen: true }]
          }} />
        </Tab>
        <Tab eventKey="components" title={PortfolioMessage.Components.niceToString()} >
          <SearchControl findOptions={{
            queryName: ProjectInitiationRequestEntity,
            filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: ctx.value, frozen: true }],
            columnOptions: [
              { token: ProjectInitiationRequestEntity.token(a => a.projectTitle) },
              { token: ProjectInitiationRequestEntity.token(a => a.totalScore) },
              { token: ProjectInitiationRequestEntity.token(a => a.entity.project) },
            ]
          }} />
        </Tab>
        <Tab eventKey="governance" title={PortfolioMessage.GovernanceStructure.niceToString()} >
          <EntityTable ctx={ctx.subCtx(a => a.steeringCommittee)} />
          <EntityDetail ctx={ctx.subCtx(a => a.managementOffice)} />
        </Tab>
        <Tab eventKey="resouce" title={PortfolioMessage.ResourcesAndBudget.niceToString()} >
          <SearchControl findOptions={{
            queryName: PlannedCapacityEntity,
            filterOptions: [{ token: PlannedCapacityEntity.token(a => a.portfolio), value: ctx.value, frozen: true }],
            columnOptionsMode: 'ReplaceAll',
            columnOptions: [
              { token: PlannedCapacityEntity.token(a => a.organizationalUnit) },
              { token: PlannedCapacityEntity.token(a => a.startDate) },
              { token: PlannedCapacityEntity.token(a => a.endDate) },
              { token: PlannedCapacityEntity.token(a => a.capacityAmount) },
            ]
          }} />
        </Tab>
        <Tab eventKey="risk" title={PortfolioMessage.RisksAndDependencies.niceToString()}>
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
        <Tab eventKey="" title={PortfolioMessage.CommunicationAndReporting.niceToString()} >
          <EntityTable ctx={ctx.subCtx(a => a.reporting)} />
          <EntityTable ctx={ctx.subCtx(a => a.communicationChannels)} />
        </Tab>
        {addAdditionalTabs(p.ctx.frame)}
      </Tabs>
    </div>
  );
}
