import React from "react";
import { AutoLine, EntityDetail, EntityLine, EntityTable, TypeContext } from "@framework/Lines";
import { Tabs, Tab } from 'react-bootstrap';
import { addAdditionalTabs } from "@framework/Frames/WidgetEmbedded";
import { SearchControl, SearchValue } from "@framework/Search";
import { useForceUpdate } from "@framework/Hooks";
import { PortfolioEntity, PortfolioMessage, PortfolioType } from "../Meros.Project.Portfolio";
import { DomainManager } from "../../Templates/Project";
import { DashboardEntity } from "../../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard";


export default function Portfolio(p: { ctx: TypeContext<PortfolioEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>
      <Tabs id="appTabs" mountOnEnter unmountOnExit>
        <Tab eventKey="overview" title={PortfolioMessage.Overview.niceToString()} >
          <div className="row">
            <div className="col-sm-3">
              <AutoLine ctx={ctx.subCtx(a => a.name)} />
            </div>
            <div className="col-sm-3">
              <div className="row">
                <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(a => a.startYear)} />
                </div>
                <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(a => a.endYear)} />
                </div>
              </div>
            </div>
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(a => a.type)}
                onChange={e => {
                  if (ctx.value.type == 'OrganizationalPortfolio') {
                    ctx.value.parentPortfolio = null;
                  }
                  forceUpdate();
                }}
              />
            </div>
            <div className="col-sm-2">
              {ctx.value.type == 'Portfolio' && <EntityLine ctx={ctx.subCtx(a => a.parentPortfolio)} create={false} findOptions={{
                queryName: PortfolioEntity,
                filterOptions: [
                  { token: PortfolioEntity.token(p => p.entity.type), value: PortfolioType.value('OrganizationalPortfolio'), frozen: true },
                ]
              }} />}
            </div>
            <div className="col-sm-2">
              <DomainManager ctx={ctx.subCtx(p => p.responsible)} domain={ctx.value} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.purpose)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.includedInScope)} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.strategicAlignment)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.excludedFromScope)} />
            </div>
          </div>
          <EntityLine ctx={ctx.subCtx(p => p.defaultDashboard)} findOptions={{
            queryName: DashboardEntity,
            filterOptions: [{ token: DashboardEntity.token(d => d.entityType!.entity!.cleanName), value: ctx.value.Type }]
          }} />

        </Tab>

        <Tab eventKey="governance" title={PortfolioMessage.GovernanceStructure.niceToString()} >
          <EntityTable ctx={ctx.subCtx(a => a.steeringCommittee)} />
          <EntityDetail ctx={ctx.subCtx(a => a.managementOffice)} />
        </Tab>

        <Tab eventKey="resouce" title={PortfolioMessage.ResourcesAndBudget.niceToString()} >

          <div className="row">
            <div className="col-sm-3">
              <AutoLine ctx={ctx.subCtx(a => a.averageDailyRate)} />
            </div>
          </div>

        </Tab>
        <Tab eventKey="" title={PortfolioMessage.CommunicationAndReporting.niceToString()} >
          <EntityTable ctx={ctx.subCtx(a => a.reporting)} />
          <EntityTable ctx={ctx.subCtx(a => a.communicationChannels)} />
        </Tab>
      </Tabs>
    </div>
  );
}


