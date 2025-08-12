import * as React from 'react'
import { useLocation, useParams, Link } from 'react-router-dom'
import { EntityLine, TypeContext } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { SearchControl, SearchValue } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { RiskCategoryTableViewer } from './RiskCategoryTable';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { auto } from '@popperjs/core';
import { WordClient } from '@extensions/Signum.Word/WordClient'
import { saveFile } from '@framework/Services';
import { Button } from 'react-bootstrap';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { EnumType, newLite } from '@framework/Reflection';
import { Navigator } from '@framework/Navigator';
import { Operations } from '@framework/Operations'
import Risk from './Risk';
import { JavascriptMessage, Lite, toLite } from '@framework/Signum.Entities';
import { DateTime } from 'luxon';
import { RiskEntity, RiskMeasureEmbedded, ProjectRiskMessage, ProjectRiskModel, RiskOperation, RiskCategoryTableEntity, RiskLibraryEntity, RiskStatusType, EscalationLevel } from '../Meros.Risk';
import { IProject, ProjectEntity, ProjectLiteModel, ProjectMessage, ProjectType } from '../../Meros.Project/Meros.Project';
import { RiskClient } from '../RiskClient';
import { ProtocolPointEntity } from '../../Meros.Protocol/Meros.Protocol';
import { Constructor } from '../../../Framework/Signum/React/Constructor';

export default function RiskManagementPage(): React.JSX.Element {
  const params = useParams() as { projectId: string | undefined};
  const url = params;

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefreshCount] = React.useState(0);

  var model = React.useMemo(() => {
    var m = ProjectRiskModel.New();
    if (url.projectId)
      m.owner = newLite(ProjectEntity, url.projectId);
    return m; 
  }, [url.projectId]);

  var risks = useAPI(() => !model.owner ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: RiskEntity, filterOptions: [
      {
        groupOperation: 'Or',
        filters: [
          { token: RiskEntity.token(e => e.entity.owner), value: model.owner },
          { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: model.owner },
        ]
      },
      { token: RiskEntity.token(e => e.entity.status), value: "Active"}
    ]
  }), [model.owner, refreshCount]);

  var wordTemplate = useAPI(() => risks == null || risks.length == 0 ? Promise.resolve(null) : RiskClient.API.getRiskTemplate(risks.first().id!.toString(), false), [risks]);
  var percentWordTemplate = useAPI(() => risks == null || risks.length == 0 ? Promise.resolve(null) : RiskClient.API.getRiskTemplate(risks!.first().id!.toString(), true), [risks]);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  var riskCategoryTable = useAPI(() => Finder.fetchEntities({
    queryName: RiskCategoryTableEntity,
    filterOptions: [
      { token: RiskCategoryTableEntity.token(a => a.entity).expression<ProjectEntity>("ProjectsAsRisk").any(), value: model.owner },
    ],
  }), [model.owner]); 

  var chanceCategoryTable = useAPI(() => Finder.fetchEntities({
    queryName: RiskCategoryTableEntity,
    filterOptions: [
      { token: RiskCategoryTableEntity.token(a => a.entity).expression<ProjectEntity>("ProjectsAsChance").any(), value: model.owner },
    ],
  }), [model.owner]); 

  if (riskCategoryTable == undefined || chanceCategoryTable == undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  return (
    <div>
      <div>
        <h3 className="my-2" style={{ color: "#373a3c" }}>{ProjectRiskMessage.RiskManagement.niceToString()}</h3>
      </div>
      <div className="row">
        <div className="col-sm-3">
          <AutoFocus><EntityLine ctx={ctx.subCtx(m => m.owner)} onChange={forceUpdate} create={false}
            label={ctx.value.owner == null ? (`${EscalationLevel.niceToString('Program')} / ${EscalationLevel.niceToString('Project') }`) : (ctx.value.owner.model as ProjectLiteModel).type == 'Program' ? EscalationLevel.niceToString('Program') : EscalationLevel.niceToString('Project')}
          /> </AutoFocus>
        </div>
        <div className="col-sm-3">
        </div>
      </div>
      <br />
      {ctx.value.owner &&
        <div>
          <h4>{ProjectRiskMessage.RiskRegister.niceToString()}</h4>
          <SearchControl
            hideFullScreenButton
            onCreate={sc => Constructor.construct(RiskEntity, { owner: model.owner }).then(r => r && Navigator.view(r))}
            findOptions={{
              queryName: RiskEntity,
              filterOptions: [
                {
                  groupOperation: 'Or',
                  filters: [
                    { token: RiskEntity.token(e => e.entity.owner), value: model.owner },
                    { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: model.owner },
                  ]
                },
                {
                  pinned:
                  {
                    label: () => ProjectMessage.OnlyActive.niceToString(),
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
            extraButtons={sc => [
              {
                order: 10, button: <Button variant="outline-success" disabled={wordTemplate == null} style={{ opacity: wordTemplate == null ? 0.3 : undefined }}
                  onClick={() => {
                    WordClient.API.createAndDownloadReport({ template: wordTemplate!, lite: model.owner }).then(response => {
                      if (!response)
                        return;

                      return saveFile(response);
                    })
                  }} >{ProjectRiskMessage.ExportToPdf.niceToString()} </Button>
              },
              {
                order: 11, button: <Button variant="outline-secondary" disabled={percentWordTemplate == null} style={{ opacity: percentWordTemplate == null ? 0.3 : undefined }}
                  onClick={() => {
                    WordClient.API.createAndDownloadReport({ template: percentWordTemplate!, lite: model.owner }).then(response => {
                      if (!response)
                        return;

                      return saveFile(response);
                    })
                  }} >{ProjectRiskMessage.ExportOnlyPercentToPdf.niceToString()} </Button>
              },
              {
                order: 12, button: <Button variant="outline-secondary" onClick={async () => {
                  var libraryLites = await Finder.findMany<RiskLibraryEntity>({
                    queryName: RiskLibraryEntity,
                    filterOptions: [{ token: RiskLibraryEntity.token(r => r.entity).expression("Projects").notAny(), value: ctx.value.owner, frozen: true }]

                  });
                  if (libraryLites && libraryLites.length > 0) {

                    var libraries = await Finder.fetchEntities({ queryName: RiskLibraryEntity, filterOptions: [{ token: RiskLibraryEntity.token(r => r.entity), operation: "IsIn", value: libraryLites }] });
                    if (libraries.length > 0) {
                      libraries.map(async rl => {
                        var risk = RiskEntity.New({
                          owner: ctx.value.owner,
                          date: DateTime.now().toISODate()!,
                          riskLibrary: toLite(rl),
                          status: 'Draft',
                          title: rl.title,
                          pESTELCategory: rl.pESTELCategory,
                          riskDescription: rl.riskDescription,
                          causeDescription: rl.causeDescription,
                          impactDescription: rl.impactDescription,
                          impactOnTime: rl.impactOnTime,
                          impactOnBudget: rl.impactOnBudget,
                          impactOnQuality: rl.impactOnQuality,
                          preventive: rl.preventiveMeasureDescription ? RiskMeasureEmbedded.New({ measureDescription: rl.preventiveMeasureDescription }) : null,
                          corrective: rl.correctiveMeasureDescription ? RiskMeasureEmbedded.New({ measureDescription: rl.correctiveMeasureDescription }) : null,
                        });
                        await Operations.API.executeEntity(risk, RiskOperation.Save);
                      });
                      Operations.notifySuccess();
                      sc.doSearch({ dataChanged: true });
                    }
                  }

                }} >{ProjectRiskMessage.ImportFromLibrary.niceToString()} </Button>
              },
              {
                order: 13, button: <Button variant="outline-secondary" onClick={async () => {
                  var protocolPoints = await Finder.findMany<ProtocolPointEntity>({
                    queryName: ProtocolPointEntity,
                    includeDefaultFilters: false,
                    filterOptions: [
                      { token: ProtocolPointEntity.token(pp => pp.project), value: ctx.value.owner, frozen: true },
                      { token: ProtocolPointEntity.token(pp => pp.entity).expression("ProtocolPointRisk"), value: null, frozen: true }
                    ]
                  });
                  if (protocolPoints && protocolPoints.length > 0) {
                    Operations.API.constructFromMultiple(protocolPoints, RiskOperation.CreateRiskFromProtocolPoint, {}).then(report => {
                      sc.markRows(report.errors);
                      Operations.notifySuccess();
                    });
                  }
                }} >{ProjectRiskMessage.ImportFromProtocolPoints.niceToString()} </Button>
              },

            ]}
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
                            { token: RiskEntity.token(e => e.entity.owner), value: model.owner },
                            { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: model.owner },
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
                            { token: RiskEntity.token(e => e.entity.owner), value: model.owner },
                            { token: RiskEntity.token(e => e.entity).expression<Lite<IProject>>("EscallatedOwners").any(), value: model.owner },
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

