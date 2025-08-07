import React from "react";
import { AutoLine, EntityDetail, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { ObjectiveEntity, PlannedBudgetEntity, PlannedCapacityEntity, PortfolioEntity, PortfolioEvaluationDimensionEntity, PortfolioMessage, PortfolioRelationshipEntity, PortfolioType, ProjectInitiationRequestEntity, ProjectInitRequestMessage, ProjectPrioritizationEntity } from "../Meros.Portfolio";
import { ProjectRiskMixin } from "../../Meros.Risk/Meros.Risk";
import PortfolioRiskManagement from "./PortfolioRiskManagement";
import { Tabs, Tab } from 'react-bootstrap';
import { getMixin, getToString, Lite, liteKey, toLite } from "@framework/Signum.Entities";
import { addAdditionalTabs } from "../../../Framework/Signum/React/Frames/WidgetEmbedded";
import { ColumnOption, SearchControl, SearchControlHandler, SearchValue } from "@framework/Search";
import { DimensionScore, ProjectInitPack, RadarChart } from "./RadarChart";
import { Finder } from "@framework/Finder";
import { useAPI, useForceUpdate } from "@framework/Hooks";
import { softCast } from "@framework/Globals";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import * as AppContext from "@framework/AppContext"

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
                  if (ctx.value.type == 'SuperPortfolio') {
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
                  { token: PortfolioEntity.token(p => p.entity.type), value: PortfolioType.value('SuperPortfolio'), frozen: true },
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
          {!ctx.value.isNew && <button className='btn btn-sm btn-outline-secondary mt-2' onClick={e => {
            e.preventDefault();
            AppContext.pushOrOpenInTab(`/planOverview/${liteKey(toLite(ctx.value))}`, e);
          }}><FontAwesomeIcon icon='chart-gantt' className='me-1'></FontAwesomeIcon>{PortfolioMessage.PlanOverview.niceToString()}</button>}
          {!ctx.value.isNew && <SearchControl showTitle="h4" findOptions={{
            queryName: ObjectiveEntity,
            filterOptions: [{ token: ObjectiveEntity.token(a => a.scope), value: ctx.value, frozen: true }]
          }} />}
        </Tab>

        {!ctx.value.isNew && ctx.value.type == 'Portfolio' && <Tab eventKey="components" title={<span>{PortfolioMessage.Components.niceToString()} <SearchValue findOptions={{
          queryName: ProjectInitiationRequestEntity,
          filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: ctx.value, frozen: true }]
        }} /></span>}>
          <SearchControl
            create={false}
            findOptions={{
              queryName: ProjectInitiationRequestEntity,
              filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: ctx.value, frozen: true }],
              columnOptionsMode: "Remove",
              columnOptions: [
                { token: ProjectInitiationRequestEntity.token(a => a.portfolio) },
                { token: ProjectInitiationRequestEntity.token(a => a.program) },
              ]
            }}
          />
        </Tab>}

        {!ctx.value.isNew && ctx.value.type == 'SuperPortfolio' && <Tab eventKey="portfolio" title={<span>{PortfolioMessage.SubPortfolios.niceToString()} <SearchValue findOptions={{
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

          {!ctx.value.isNew && <div className="row">
            <div className="col-sm-6">
              <SearchControl showTitle="h4" findOptions={{
                queryName: PlannedBudgetEntity,
                filterOptions: [{ token: PlannedBudgetEntity.token(a => a.source), value: ctx.value, frozen: true }],
                columnOptionsMode: 'ReplaceAll',
                columnOptions: [
                  { token: PlannedBudgetEntity.token(a => a.startDate) },
                  { token: PlannedBudgetEntity.token(a => a.endDate) },
                  { token: PlannedBudgetEntity.token(a => a.budgetAmount) },
                ]
              }} />
            </div>
            <div className="col-sm-6">
              <SearchControl showTitle="h4" findOptions={{
                queryName: PlannedCapacityEntity,
                filterOptions: [{ token: PlannedCapacityEntity.token(a => a.source), value: ctx.value, frozen: true }],
                columnOptionsMode: 'ReplaceAll',
                columnOptions: [
                  { token: PlannedCapacityEntity.token(a => a.role) },
                  { token: PlannedCapacityEntity.token(a => a.startDate) },
                  { token: PlannedCapacityEntity.token(a => a.endDate) },
                  { token: PlannedCapacityEntity.token(a => a.capacityAmount) },
                  { token: PlannedCapacityEntity.token(a => a.entity).expression("Allocated") },
                ]
              }} />
            </div>
          </div>}
        </Tab>
        <Tab eventKey="risk" title={PortfolioMessage.RisksAndDependencies.niceToString()}>
          {!ctx.value.isNew && <SearchControl findOptions={{
            queryName: PortfolioRelationshipEntity,
            filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.source), value: ctx.value, frozen: true }],
            columnOptionsMode: 'ReplaceAll',
            columnOptions: [
              { token: PortfolioRelationshipEntity.token(a => a.target) },
              { token: PortfolioRelationshipEntity.token(a => a.type) },
            ]
          }} />}
          <EntityDetail ctx={ctx.subCtx(ProjectRiskMixin).subCtx(p => p.riskManagement)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()}
            getComponent={rctx => {
              return (
                <div style={{ overflowX: 'hidden' }}>
                  <div className="row">
                    <div className="col-sm-6">
                      <AutoLine ctx={rctx.subCtx(a => a.riskManager)} />
                      <AutoLine ctx={rctx.subCtx(a => a.overallValue)} />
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
          {!ctx.value.isNew && getMixin(ctx.value, ProjectRiskMixin)?.riskManagement?.riskCategoryTable != null && <PortfolioRiskManagement portfolio={ctx.value} />}
        </Tab>
        <Tab eventKey="" title={PortfolioMessage.CommunicationAndReporting.niceToString()} >
          <EntityTable ctx={ctx.subCtx(a => a.reporting)} />
          <EntityTable ctx={ctx.subCtx(a => a.communicationChannels)} />
        </Tab>
        {!ctx.value.isNew && <Tab eventKey="prioritization" title={ProjectPrioritizationEntity.nicePluralName()} >
          <SearchControl findOptions={{
            queryName: ProjectPrioritizationEntity,
            filterOptions: [{ token: ProjectPrioritizationEntity.token(a => a.entity.portfolio), value: ctx.value, frozen: true }]
          }} />
        </Tab>}
      </Tabs>
    </div>
  );
}


export function PortfolioComponents(p: { portfolio: Lite<PortfolioEntity> }): React.ReactElement {

  var dimensions = Finder.useFetchLites({
    queryName: PortfolioEvaluationDimensionEntity,
    filterOptions: [{
      token: PortfolioEvaluationDimensionEntity.token(a => a.entity.globalConfiguration),
      operation: "DistinctTo"
    }],
  });

  var projects = useAPI(() => dimensions && Finder.getResultTable({
    queryName: ProjectInitiationRequestEntity,
    filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: p.portfolio, frozen: true }],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      ...dimensions.map(dim => softCast<ColumnOption>({
        token: ProjectInitiationRequestEntity.token(a => a.entity).indexer(ProjectInitRequestMessage.Dimension.name, getToString(dim))
      }))
    ],
    pagination: { mode: "All" }
  }), [p.portfolio, dimensions]);

  var projectsDic = projects && projects.rows.map<ProjectInitPack>(rr => {
    return ({
      label: rr.entity as Lite<ProjectInitiationRequestEntity>,
      color: "#888",
      dimensions: dimensions!.map<DimensionScore>((d, i) => ({
        dimension: d,
        score: rr.columns[i]
      }))
    });
  }).toMap(a => a.label.id!);

  const forceUpdate = useForceUpdate();

  const refPositions = React.useRef<SearchControlHandler>(null);

  return (
    <>
      <SearchControl findOptions={{
        queryName: ProjectInitiationRequestEntity,
        filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: p.portfolio, frozen: true }],
        //columnOptions: [
        //  { token: ProjectInitiationRequestEntity.token(a => a.projectTitle) },
        //  { token: ProjectInitiationRequestEntity.token(a => a.totalScore) },
        //  { token: ProjectInitiationRequestEntity.token(a => a.entity.project) },
        //]
      }}
        onResult={(table, dataChange, sc) => { sc.setState({ selectedRows: table.rows.clone() }, () => forceUpdate()); }}
        ref={refPositions}
        onSelectionChanged={forceUpdate}
      />
      {dimensions && projectsDic && <RadarChart
        dimension={dimensions}
        w={400}
        h={400}
        projects={[
          ...refPositions.current?.searchControlLoaded?.state.selectedRows?.map(row => projectsDic!.get(row.entity!.id!)!) ?? []
        ].orderByDescending(a => a.dimensions.sum(a => a.score ?? 0))} />
      }
    </>
  );
}
