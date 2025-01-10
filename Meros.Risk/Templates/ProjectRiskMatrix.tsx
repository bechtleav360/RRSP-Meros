import * as React from 'react'
import { useParams } from 'react-router-dom'
import { TypeContext } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { SearchValue } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { RiskCategoryTableViewer } from './RiskCategoryTable';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { auto } from '@popperjs/core';
import { newLite } from '@framework/Reflection';
import { JavascriptMessage } from '@framework/Signum.Entities';
import { ProjectRiskEntity, ProjectRiskMessage, ProjectRiskModel, RiskCategoryTableEntity } from '../Meros.Risk';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { RiskClient } from '../RiskClient';
import * as AppContext from "@framework/AppContext"

export default function ProjectRiskMatrix(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const [refreshCount, setRefreshCount] = React.useState(0);

  var risks = useAPI(() => Finder.fetchEntities({
    queryName: ProjectRiskEntity, filterOptions: [
      { token: ProjectRiskEntity.token(e => e.entity.project), value: ctx.value},
      { token: ProjectRiskEntity.token(e => e.entity.status), value: "Active" }
    ]
  }), [ctx.value, refreshCount]);

  var riskCategoryTable = useAPI(() => Finder.fetchEntities({
    queryName: RiskCategoryTableEntity,
    filterOptions: [
      { token: RiskCategoryTableEntity.token(a => a.entity).expression<ProjectEntity>("ProjectsAsRisk").any(), value: ctx.value},
    ],
  }), [ctx.value]);

  var chanceCategoryTable = useAPI(() => Finder.fetchEntities({
    queryName: RiskCategoryTableEntity,
    filterOptions: [
      { token: RiskCategoryTableEntity.token(a => a.entity).expression<ProjectEntity>("ProjectsAsChance").any(), value: ctx.value},
    ],
  }), [ctx.value]);

  if (riskCategoryTable == undefined || chanceCategoryTable == undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  return (
    <div style={{ overflowX: 'hidden' }}>
      <div>
        <button className='btn btn-sm btn-outline-secondary'
          onClick={e => {
            e.preventDefault();
            AppContext.navigate(`/riskManagement/${ctx.value.id}`)
          }}
        >
          <FontAwesomeIcon icon="triangle-exclamation" color="orange" className='me-1' />
          {ProjectRiskEntity.nicePluralName()}
        </button>
      </div>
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
                  queryName: ProjectRiskEntity,
                  includeDefaultFilters: false,
                  filterOptions: [
                    { token: ProjectRiskEntity.token(a => a.project), value: ctx.value},
                    { token: ProjectRiskEntity.token(a => a.type), value: "Risk" },
                    { token: ProjectRiskEntity.token(a => a.status), value: "Active" },
                    { token: ProjectRiskEntity.token(a => a.probability), operation: 'GreaterThanOrEqual', value: cc.probability.minValue },
                    { token: ProjectRiskEntity.token(a => a.probability), operation: 'LessThanOrEqual', value: cc.probability.maxValue },
                    { token: ProjectRiskEntity.token(a => a.impact), operation: 'GreaterThanOrEqual', value: cc.impact.minValue },
                    { token: ProjectRiskEntity.token(a => a.impact), operation: 'LessThanOrEqual', value: cc.impact.maxValue },
                  ]
                }}
                  initialValue={risks?.filter(r => r.type == 'Risk' && r.probability != null && r.probability >= cc.probability.minValue && r.probability <= cc.probability.maxValue &&
                    r.impact != null && r.impact >= cc.impact.minValue && r.impact <= cc.impact.maxValue).length ?? 0}
                  isLink
                  onExplored={() => setRefreshCount(a => a + 1)}
                  onRender={(val, controller) => val > 0 ? <div className="sf-pointer rounded-circle" onClick={controller.handleClick} title={ProjectRiskEntity.nicePluralName()}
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
                  queryName: ProjectRiskEntity,
                  includeDefaultFilters: false,
                  filterOptions: [
                    { token: ProjectRiskEntity.token(a => a.project), value: ctx.value},
                    { token: ProjectRiskEntity.token(a => a.type), value: "Chance" },
                    { token: ProjectRiskEntity.token(a => a.status), value: "Active" },
                    { token: ProjectRiskEntity.token(a => a.probability), operation: 'GreaterThanOrEqual', value: cc.probability.minValue },
                    { token: ProjectRiskEntity.token(a => a.probability), operation: 'LessThanOrEqual', value: cc.probability.maxValue },
                    { token: ProjectRiskEntity.token(a => a.impact), operation: 'GreaterThanOrEqual', value: cc.impact.minValue },
                    { token: ProjectRiskEntity.token(a => a.impact), operation: 'LessThanOrEqual', value: cc.impact.maxValue },
                  ]
                }}
                  initialValue={risks?.filter(r => r.type == 'Chance' && r.probability != null && r.probability >= cc.probability.minValue && r.probability <= cc.probability.maxValue &&
                    r.impact != null && r.impact >= cc.impact.minValue && r.impact <= cc.impact.maxValue).length ?? 0}
                  isLink
                  onExplored={() => setRefreshCount(a => a + 1)}
                  onRender={(val, controller) => val > 0 ? <div className="sf-pointer rounded-circle" onClick={controller.handleClick} title={ProjectRiskEntity.nicePluralName()}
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
    </div >
  );
}

