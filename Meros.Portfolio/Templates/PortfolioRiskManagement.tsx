import * as React from 'react'
import { useLocation, useParams, Link } from 'react-router-dom'
import { EntityLine, TypeContext } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { SearchControl, SearchValue } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { RiskCategoryTableViewer } from '../../Meros.Risk/Templates/RiskCategoryTable';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { auto } from '@popperjs/core';
import { WordClient } from '@extensions/Signum.Word/WordClient'
import { saveFile } from '@framework/Services';
import { Button } from 'react-bootstrap';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { newLite } from '@framework/Reflection';
import { Navigator } from '@framework/Navigator';
import { Operations } from '@framework/Operations'
import Risk from '../../Meros.Risk/Templates/Risk';
import { JavascriptMessage, Lite, toLite } from '@framework/Signum.Entities';
import { DateTime } from 'luxon';
import { RiskEntity, RiskMeasureEmbedded, ProjectRiskMessage, ProjectRiskModel, RiskOperation, RiskCategoryTableEntity, RiskLibraryEntity, RiskStatusType } from '../../Meros.Risk/Meros.Risk';
import { IProject, ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { RiskClient } from '../../Meros.Risk/RiskClient';
import { ProtocolPointEntity } from '../../Meros.Protocol/Meros.Protocol';
import { PortfolioEntity } from '../Meros.Portfolio';
import { Constructor } from '../../../Framework/Signum/React/Constructor';

export default function PortfolioRiskManagement(p: { portfolio: PortfolioEntity }): React.JSX.Element {

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefreshCount] = React.useState(0);

  var risks = useAPI(() => Finder.fetchEntities({
    queryName: RiskEntity, filterOptions: [
      {
        groupOperation: 'Or',
        filters: [
          { token: RiskEntity.token(e => e.entity.owner), value: p.portfolio },
          { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: p.portfolio },
        ]
      },
      { token: RiskEntity.token(e => e.entity.owner), value: p.portfolio },
      { token: RiskEntity.token(e => e.entity.status), value: "Active"}
    ]
  }), [p.portfolio, refreshCount]);

  var riskCategoryTable = useAPI(() => Finder.fetchEntities({
    queryName: RiskCategoryTableEntity,
    filterOptions: [
      { token: RiskCategoryTableEntity.token(a => a.entity).expression<PortfolioEntity>("PortfolioAsRisk").any(), value: p.portfolio },
    ],
  }), [p.portfolio]); 

  var chanceCategoryTable = useAPI(() => Finder.fetchEntities({
    queryName: RiskCategoryTableEntity,
    filterOptions: [
      { token: RiskCategoryTableEntity.token(a => a.entity).expression<PortfolioEntity>("PortfolioAsChance").any(), value: p.portfolio },
    ],
  }), [p.portfolio]); 

  if (riskCategoryTable == undefined || chanceCategoryTable == undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  return (
    <div>
      <div>
        <h3 className="my-2" style={{ color: "#373a3c" }}>{ProjectRiskMessage.RiskManagement.niceToString()}</h3>
      </div>
      {p.portfolio &&
        <div>
          <SearchControl
            hideFullScreenButton
            onCreate={sc => Constructor.construct(RiskEntity, { owner: toLite(p.portfolio) }).then(r => r && Navigator.view(r))}
            findOptions={{
              queryName: RiskEntity,
              filterOptions: [
                {
                  groupOperation: 'Or',
                  filters: [
                    { token: RiskEntity.token(e => e.entity.owner), value: p.portfolio },
                    { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: p.portfolio },
                  ]
                },
                {
                  pinned:
                  {
                    label: ProjectMessage.OnlyActive.niceToString(),
                    column: 0,
                    active: "Checkbox_Checked"
                  },
                  token: RiskEntity.token(a => a.status),
                  operation: 'DistinctTo',
                  value: RiskStatusType.value("Inactive"),
                },
                {
                  token: RiskEntity.token(r => r.type),
                  pinned: { column: 1, active: "WhenHasValue" }
                }
              ],
              columnOptionsMode: 'ReplaceAll',
              columnOptions: [
                { token: RiskEntity.token(r => r.id) },
                { token: RiskEntity.token(r => r.type) },
                { token: RiskEntity.token(r => r.entity).expression("Escalated") },
                { token: RiskEntity.token(r => r.origin) },
                { token: RiskEntity.token(r => r.customer) },
                { token: RiskEntity.token(r => r.riskNumber) },
                { token: RiskEntity.token(r => r.date) },
                { token: RiskEntity.token(r => r.title) },
                { token: RiskEntity.token(r => r.riskReporter) },
                { token: RiskEntity.token(r => r.pESTELCategory) },
                { token: RiskEntity.token(r => r.riskOwner) },
                { token: RiskEntity.token(r => r.impactOnTime) },
                { token: RiskEntity.token(r => r.impactOnBudget) },
                { token: RiskEntity.token(r => r.impactOnQuality) },
                { token: RiskEntity.token(r => r.probability) },
                { token: RiskEntity.token(r => r.impact) },
                { token: RiskEntity.token(r => r.entity).expression("RiskValue"), summaryToken: RiskEntity.token(r => r.entity).expression("RiskValue").sum() },
                { token: RiskEntity.token(r => r.category) },
                { token: RiskEntity.token(r => r.selectedMeasure) },
                { token: RiskEntity.token(r => r.entity).expression("MeasuredRiskValue"), summaryToken: RiskEntity.token(r => r.entity).expression("MeasuredRiskValue").sum() },
                { token: RiskEntity.token(r => r.priority) },
                { token: RiskEntity.token(r => r.status) },
              ]
            }}
            deps={[refreshCount]}
            onNavigated={() => setRefreshCount(i => i + 1)}
            onSearch={(fo, dataChanged) => dataChanged && setRefreshCount(a => a + 1)}
          />
          <br />
          {(riskCategoryTable?.[0] == null || chanceCategoryTable?.[0] == null) && <h4 className="text-danger">{ProjectRiskMessage.RiskManagementSettingsIsEmpty.niceToString()} </h4>}
          {riskCategoryTable?.[0] && chanceCategoryTable?.[0] && <div className="row">
            <div className="col-sm-0 col-lg-1 col-xl-2">
            </div>

            <div className="row">
              <div className="col-xl-6 text-center">
                <h4>{ProjectRiskMessage.Risks.niceToString()}</h4>
                <RiskCategoryTableViewer entity={riskCategoryTable[0]}
                  cellContent={cc =>
                    <SearchValue findOptions={{
                      queryName: RiskEntity,
                      includeDefaultFilters: false,
                      filterOptions: [
                        {
                          groupOperation: 'Or',
                          filters: [
                            { token: RiskEntity.token(e => e.entity.owner), value: p.portfolio },
                            { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: p.portfolio },
                          ]
                        },
                        { token: RiskEntity.token(a => a.type), value: "Risk"},
                        { token: RiskEntity.token(a => a.status), value: "Active" },
                        { token: RiskEntity.token(a => a.probability), operation: 'GreaterThanOrEqual', value: cc.probability.minValue },
                        { token: RiskEntity.token(a => a.probability), operation: 'LessThanOrEqual', value: cc.probability.maxValue },
                        { token: RiskEntity.token(a => a.impact), operation: 'GreaterThanOrEqual', value: cc.impact.minValue },
                        { token: RiskEntity.token(a => a.impact), operation: 'LessThanOrEqual', value: cc.impact.maxValue },
                      ]
                    }}
                      initialValue={risks?.filter(r => r.type == 'Risk' && r.probability != null && r.probability >= cc.probability.minValue && r.probability <= cc.probability.maxValue &&
                        r.impact != null && r.impact >= cc.impact.minValue && r.impact <= cc.impact.maxValue).length ?? 0}
                      isLink
                      onExplored={() => setRefreshCount(a => a + 1)}
                      onRender={(val, controller) => val > 0 ? <div className="sf-pointer rounded-circle" onClick={controller.handleClick} title={RiskEntity.nicePluralName()}
                        style={{
                          textAlign: "center",
                          width: "25px",
                          height: "25px",
                          marginLeft: auto,
                          marginRight: auto,
                          border: "1px solid gray",
                          backgroundColor: 'mintcream',
                        }}><small>{val} </small></div> : undefined}
                    />
                  }
                />
              </div>

              <div className="col-xl-6 text-center">
                <h4>{ProjectRiskMessage.Chances.niceToString()}</h4>
                <RiskCategoryTableViewer entity={chanceCategoryTable[0]}
                  cellContent={cc =>
                    <SearchValue findOptions={{
                      queryName: RiskEntity,
                      includeDefaultFilters: false,
                      filterOptions: [
                        {
                          groupOperation: 'Or',
                          filters: [
                            { token: RiskEntity.token(e => e.entity.owner), value: p.portfolio },
                            { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: p.portfolio },
                          ]
                        },
                        { token: RiskEntity.token(a => a.type), value: "Chance"},
                        { token: RiskEntity.token(a => a.status), value: "Active" },
                        { token: RiskEntity.token(a => a.probability), operation: 'GreaterThanOrEqual', value: cc.probability.minValue },
                        { token: RiskEntity.token(a => a.probability), operation: 'LessThanOrEqual', value: cc.probability.maxValue },
                        { token: RiskEntity.token(a => a.impact), operation: 'GreaterThanOrEqual', value: cc.impact.minValue },
                        { token: RiskEntity.token(a => a.impact), operation: 'LessThanOrEqual', value: cc.impact.maxValue },
                      ]
                    }}
                      initialValue={risks?.filter(r => r.type == 'Chance' && r.probability != null && r.probability >= cc.probability.minValue && r.probability <= cc.probability.maxValue &&
                        r.impact != null && r.impact >= cc.impact.minValue && r.impact <= cc.impact.maxValue).length ?? 0}
                      isLink
                      onExplored={() => setRefreshCount(a => a + 1)}
                      onRender={(val, controller) => val > 0 ? <div className="sf-pointer rounded-circle" onClick={controller.handleClick} title={RiskEntity.nicePluralName()}
                        style={{
                          textAlign: "center",
                          width: "25px",
                          height: "25px",
                          marginLeft: auto,
                          marginRight: auto,
                          border: "1px solid gray",
                          backgroundColor: 'mintcream',
                        }}><small>{val} </small></div> : undefined}
                    />
                  }
                />
              </div>
            </div>
          </div>}
        </div>
      }
    </div>
  );
}

