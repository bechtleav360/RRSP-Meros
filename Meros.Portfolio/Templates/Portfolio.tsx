import React from "react";
import { AutoLine, EntityDetail, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { ObjectiveEntity, PlannedBudgetEntity, PlannedCapacityEntity, PortfolioEntity, PortfolioEvaluationDimensionEntity, PortfolioMessage, PortfolioRelationshipEntity, PortfolioType, ProjectInitiationRequestEntity, ProjectInitRequestMessage } from "../Meros.Portfolio";
import { ProjectRiskMixin } from "../../Meros.Risk/Meros.Risk";
import PortfolioRiskManagement from "./PortfolioRiskManagement";
import { Tabs, Tab } from 'react-bootstrap';
import { FrameMessage, getToString, Lite } from "@framework/Signum.Entities";
import { addAdditionalTabs } from "../../../Framework/Signum/React/Frames/WidgetEmbedded";
import { ColumnOption, SearchControl, SearchControlHandler } from "@framework/Search";
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import UserCircle from "@extensions/Signum.Authorization/Templates/UserCircle";
import { DimensionScore, ProjectInitPack, RadarChart } from "./RadarChart";
import { Finder } from "@framework/Finder";
import { useAPI, useForceUpdate } from "@framework/Hooks";
import { ChartColumnType } from "@extensions/Signum.Chart/Signum.Chart";
import { softCast } from "@framework/Globals";

export default function Portfolio(p: { ctx: TypeContext<PortfolioEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <Tabs id="appTabs" defaultActiveKey={"overview"} mountOnEnter unmountOnExit>
        <Tab eventKey="overview" title={PortfolioMessage.Overview.niceToString()} >
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.name)} />
            </div>
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(a => a.type)}
                onChange={e => {
                  if (ctx.value.type == 'SuperPortfolio') {
                    ctx.value.parentPortfolio = null;
                    ctx.value.modified = true;
                    forceUpdate();
                  }
                }}
                helpText={ctx.value.type == 'Portfolio' && < EntityLine ctx={ctx.subCtx(a => a.parentPortfolio)} findOptions={{
                  queryName: PortfolioEntity,
                  filterOptions: [
                    { token: PortfolioEntity.token(p => p.entity.type), value: PortfolioType.value('SuperPortfolio'), frozen: true },
                  ]
                }} />}
              />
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
            queryName: ObjectiveEntity,
            filterOptions: [{ token: ObjectiveEntity.token(a => a.scope), value: ctx.value, frozen: true }]
          }} />
        </Tab>
        {ctx.value.type == 'Portfolio' && <Tab eventKey="components" title={PortfolioMessage.Components.niceToString()} >
          <SearchControl findOptions={{
            queryName: ProjectInitiationRequestEntity,
            filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: ctx.value, frozen: true }]
          }} />
        </Tab>}
        <Tab eventKey="governance" title={PortfolioMessage.GovernanceStructure.niceToString()} >
          <EntityTable ctx={ctx.subCtx(a => a.steeringCommittee)} />
          <EntityDetail ctx={ctx.subCtx(a => a.managementOffice)} />
        </Tab>
        <Tab eventKey="resouce" title={PortfolioMessage.ResourcesAndBudget.niceToString()} >
          <SearchControl findOptions={{
            queryName: PlannedBudgetEntity,
            filterOptions: [{ token: PlannedBudgetEntity.token(a => a.source), value: ctx.value, frozen: true }],
            columnOptionsMode: 'ReplaceAll',
            columnOptions: [
              { token: PlannedBudgetEntity.token(a => a.startDate) },
              { token: PlannedBudgetEntity.token(a => a.endDate) },
              { token: PlannedBudgetEntity.token(a => a.budgetAmount) },
            ]
          }} />

          <SearchControl findOptions={{
            queryName: PlannedCapacityEntity,
            filterOptions: [{ token: PlannedCapacityEntity.token(a => a.source), value: ctx.value, frozen: true }],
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
          <SearchControl findOptions={{
            queryName: PortfolioRelationshipEntity,
            filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.source), value: ctx.value, frozen: true }],
            columnOptionsMode: 'ReplaceAll',
            columnOptions: [
              { token: PortfolioRelationshipEntity.token(a => a.related) },
              { token: PortfolioRelationshipEntity.token(a => a.type) },  
            ]
          }} />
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

function PortfolioComponents(p: { ctx: TypeContext<PortfolioEntity> }) {

  var dimensions = Finder.useFetchLites({
    queryName: PortfolioEvaluationDimensionEntity,
    filterOptions: [{
      token: PortfolioEvaluationDimensionEntity.token(a => a.entity.globalConfiguration),
      operation: "DistinctTo"
    }],
  });

  var projects = useAPI(() => dimensions && Finder.getResultTable({
    queryName: ProjectInitiationRequestEntity,
    filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: p.ctx.value, frozen: true }],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      ...dimensions.map(dim => softCast<ColumnOption>({
        token: ProjectInitiationRequestEntity.token(a => a.entity).indexer(ProjectInitRequestMessage.Dimension.name, getToString(dim))
      }))
    ],
    pagination: { mode: "All" }
  }), [p.ctx.value, dimensions]);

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
        filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: p.ctx.value, frozen: true }],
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
          ...refPositions.current!.searchControlLoaded!.state.selectedRows!.map(row => projectsDic!.get(row.entity!.id!)!) ?? []
        ].orderByDescending(a => a.dimensions.sum(a => a.score ?? 0))} />
      }
    </>
  );
}
