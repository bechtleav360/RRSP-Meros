import React from "react";
import { AutoLine, EntityDetail, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { Tabs, Tab } from 'react-bootstrap';
import { addAdditionalTabs } from "../../../Framework/Signum/React/Frames/WidgetEmbedded";
import { SearchControl, SearchValue } from "@framework/Search";
import { useForceUpdate } from "@framework/Hooks";
import { PortfolioEntity, PortfolioMessage, PortfolioType } from "../Meros.Project";

export default function Portfolio(p: { ctx: TypeContext<PortfolioEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const [typeIsReadonly, setTypeIsReadonly] = React.useState(ctx.value.parentPortfolio != null);

  return (
    <div>
      <Tabs id="appTabs" mountOnEnter unmountOnExit>
        {addAdditionalTabs(p.ctx.frame)}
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
              <AutoLine ctx={ctx.subCtx(a => a.type)} readOnly={typeIsReadonly ? true : undefined}
                onChange={e => {
                  if (ctx.value.type == 'OrganizationalPortfolio') {
                    ctx.value.parentPortfolio = null;
                    forceUpdate();
                  }
                }}
              />
            </div>
            <div className="col-sm-2">
              {ctx.value.type == 'Portfolio' && <EntityLine ctx={ctx.subCtx(a => a.parentPortfolio)} readOnly findOptions={{
                queryName: PortfolioEntity,
                filterOptions: [
                  { token: PortfolioEntity.token(p => p.entity.type), value: PortfolioType.value('OrganizationalPortfolio'), frozen: true },
                ]
              }} />}
            </div>
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(a => a.responsible)} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.purpose)} />
              <AutoLine ctx={ctx.subCtx(a => a.strategicAlignment)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.includedInScope)} />
              <AutoLine ctx={ctx.subCtx(a => a.excludedFromScope)} />
            </div>
          </div>
        </Tab>


        {!ctx.value.isNew && ctx.value.type == 'OrganizationalPortfolio' && <Tab eventKey="portfolio" title={<span>{PortfolioMessage.SubPortfolios.niceToString()} <SearchValue findOptions={{
          queryName: PortfolioEntity,
          filterOptions: [{ token: PortfolioEntity.token(a => a.parentPortfolio), value: ctx.value, frozen: true }]
        }} /></span>}>
          <SearchControl findOptions={{
            queryName: PortfolioEntity,
            filterOptions: [{ token: PortfolioEntity.token(a => a.parentPortfolio), value: ctx.value, frozen: true }]
          }} />
        </Tab>}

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


