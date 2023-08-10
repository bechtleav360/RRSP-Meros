import * as React from 'react'
import { Binding, EntityDetail, EntityLine, EntityTable, FetchAndRemember, TypeContext, ValueLine } from '@framework/Lines';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import * as Finder from '@framework/Finder';
import { EntityLink, SearchValueLine } from '@framework/Search';
import HtmlEditor from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Tabs } from 'react-bootstrap';
import { Tab } from 'react-bootstrap';
import { RiskCategoryTableViewer } from './RiskCategoryTable';
import { is } from '@framework/Signum.Entities'
import { addAdditionalTabs } from '@framework/Frames/WidgetEmbedded';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import ProjectRiskMeasure from './ProjectRiskMeasure';
import { ProjectRiskEntity, ProjectRiskMeasureEmbedded, ProjectRiskMessage, RiskCategoryEntity, RiskCategoryTableEntity, RiskLibraryEntity } from '../Meros.Risk';
import { ExternalProjectMemberEntity, ProjectEntity, ProjectMemberEntity } from '../../Meros.Project/Meros.Project';
import { MilestoneEntity, ProtocolPointEntity } from '../../Meros.Protocol/Meros.Protocol';

export default function ProjectRisk(p: { ctx: TypeContext<ProjectRiskEntity> }) {
  const forceUpdate = useForceUpdate();

  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var riskCategoryTable = useAPI(() => Finder.fetchEntities({
    queryName: RiskCategoryTableEntity,
    filterOptions: [
      { token: RiskCategoryTableEntity.token(a => a.entity).expression<ProjectEntity>("ProjectsAs" + ctx.value.type).any(), value: ctx.value.project },
    ],
  }), [ctx.value.project, ctx.value.type]); 

  var categoryColor = Finder.useInDB(ctx.value.category, RiskCategoryEntity.token(c => c.color));

  async function getFromLibrary(): Promise<boolean> {

    var libraryLite = await Finder.find<RiskLibraryEntity>({
      queryName: RiskLibraryEntity,
      filterOptions: [{ token: RiskLibraryEntity.token(r => r.entity).expression("Projects").noOne(), value: ctx.value.project, frozen: true }]
    });

    if (libraryLite == null)
      return false;

    ctx.value.riskLibrary = libraryLite;
    ctx.value.modified = true;

    var library = await Finder.fetchEntities({
      queryName: RiskLibraryEntity,
      filterOptions: [
        { token: ProjectMemberEntity.token(a => a.entity), value: libraryLite },
      ],
    });

    var riskLibrary = library.singleOrNull();

    if (riskLibrary) {
      var e = p.ctx.value;

      e.title = riskLibrary.title;
      e.pESTELCategory = riskLibrary.pESTELCategory;

      if (riskLibrary.riskDescription)
        e.riskDescription = riskLibrary.riskDescription;

      if (riskLibrary.causeDescription)
        e.causeDescription = riskLibrary.causeDescription;

      if (riskLibrary.impactDescription)
        e.impactDescription = riskLibrary.impactDescription;

      e.impactOnTime = riskLibrary.impactOnTime;
      e.impactOnBudget = riskLibrary.impactOnBudget;
      e.impactOnQuality = riskLibrary.impactOnQuality;

      if (riskLibrary.preventiveMeasureDescription) {
        if (!e.preventive)
          e.preventive = ProjectRiskMeasureEmbedded.New();

        e.preventive.measureDescription = riskLibrary.preventiveMeasureDescription;
      }

      if (riskLibrary.correctiveMeasureDescription) {
        if (!e.corrective)
          e.corrective = ProjectRiskMeasureEmbedded.New();

        e.corrective.measureDescription = riskLibrary.correctiveMeasureDescription;
      }
      e.modified = true;
    }
    return true;
  }

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly />
          <ValueLine ctx={ctx.subCtx(b => b.date)} readOnly />
          <ValueLine ctx={ctx.subCtx(b => b.riskNumber)} />
          <ValueLine ctx={ctx.subCtx(b => b.type)} onChange={forceUpdate} />
          {ctx.value.milestone &&
            <>
              <EntityDetail ctx={ctx.subCtx(b => b.milestone, { formSize: "sm" })} readOnly getComponent={(mctx: TypeContext<MilestoneEntity>) => {
                return (
                  <div >
                    <EntityLink lite={ctx.value.milestone!} />
                    <br />
                    <ValueLine ctx={mctx.subCtx(b => b.name)} />
                    <ValueLine ctx={mctx.subCtx(b => b.targetDate)} />
                    <EntityLine ctx={mctx.subCtx(b => b.responsible)} />
                    <ValueLine ctx={mctx.subCtx(b => b.description)} />
                  </div>
                );
              }} />
            </>}
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(b => b.title)} />
          <EntityLine ctx={ctx.subCtx(b => b.customer)} />
          <ValueLine ctx={ctx.subCtx(b => b.origin)} />
          {ctx.value.protocolPoint &&
            <>
              <EntityDetail ctx={ctx.subCtx(b => b.protocolPoint)} readOnly getComponent={(ppctx: TypeContext<ProtocolPointEntity>) => {
                return (
                  <div >
                    <EntityLink lite={ctx.value.protocolPoint!} style={{ whiteSpace: 'break-spaces' }} />
                    <br/>
                    <label className="label-sm">{ProtocolPointEntity.nicePropertyName(pp => pp.description)}</label>
                    <HtmlEditorLine
                      ctx={ppctx.subCtx(pp => pp.description)}
                      small
                      htmlAttributes={{ style: { backgroundColor: "#e9ecef" } }}
                      readOnly
                      toolbarButtons={() => <div />}
                    />
                  </div>
                );
              }} />
            </>}
        </div>
      </div>
      <br />
      <div className="d-flex justify-content-end">
        <button className="btn btn-sm btn-warning" onClick={e => {
              e.preventDefault();
              getFromLibrary().then(r => r && forceUpdate());
        }} >
          <FontAwesomeIcon icon={"paste"} />&nbsp;{ProjectRiskMessage.GetRiskFromLibrary.niceToString()}
        </button>
      </div>
      <Tabs id="appTabs" mountOnEnter>
        <Tab eventKey="identification" title={ProjectRiskMessage.RiskIdentification.niceToString()}>
          <div className="row">
            <div className="col-sm-6">
              <EntityLine ctx={ctx.subCtx(b => b.riskReporter)}
                findOptionsDictionary={{
                  [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), value: p.ctx.value.project }] },
                  [ExternalProjectMemberEntity.typeName]: {
                    queryName: ExternalProjectMemberEntity,
                    filterOptions: [
                      { token: ExternalProjectMemberEntity.token(a => a.project), value: p.ctx.value.project },
                    ]
                  },
                }} />             
              <ValueLine ctx={ctx.subCtx(b => b.pESTELCategory)} />
              <ValueLine ctx={ctx.subCtx(b => b.impactOnTime)} />
              <ValueLine ctx={ctx.subCtx(b => b.impactOnBudget)} />
              <ValueLine ctx={ctx.subCtx(b => b.impactOnQuality)} />
              <ValueLine ctx={ctx.subCtx(b => b.status)} />
            </div>
            <div className="col-sm-6">
              <EntityLine ctx={ctx.subCtx(b => b.riskOwner)}
                findOptionsDictionary={{
                  [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), value: p.ctx.value.project }] },
                  [ExternalProjectMemberEntity.typeName]: {
                    queryName: ExternalProjectMemberEntity,
                    filterOptions: [
                      { token: ExternalProjectMemberEntity.token(a => a.project), value: p.ctx.value.project },
                    ]
                  },
                }} />             
              <ValueLine ctx={ctx.subCtx(b => b.riskDescription)} mandatory={"warning"} />
              <ValueLine ctx={ctx.subCtx(b => b.causeDescription)} mandatory={"warning"} />
              <ValueLine ctx={ctx.subCtx(b => b.impactDescription)} mandatory={"warning"} />
            </div>
          </div>
        </Tab>

        <Tab eventKey="assessment" title={<span> {ProjectRiskMessage.RiskAssessment.niceToString()} &nbsp;
          <FontAwesomeIcon icon="circle" color={categoryColor ?? "gray"} /> </span>} >
          <div className="row">
            <div className="col-sm-6">
              <ValueLine ctx={ctx.subCtx(b => b.probability)} />
              <ValueLine ctx={ctx.subCtx(b => b.impact)} />
              <EntityLine ctx={ctx.subCtx(b => b.category)} readOnly view={false}
                inputAttributes={{
                  style: {
                    backgroundColor: categoryColor ?? undefined
                  }
                }} />
            </div>
            <div className="col-sm-6">
            </div>
          </div>
          <br />
          {riskCategoryTable && riskCategoryTable[0] && <RiskCategoryTableViewer entity={riskCategoryTable[0]} cellContent={cc => <div style={{ color: (cc.category?.fontColor ?? undefined) }}>
            {is(cc.category, ctx.value.category) && ctx.value.probability != null && ctx.value.impact != null &&
              ctx.value.probability >= cc.probability.minValue && ctx.value.probability <= cc.probability.maxValue &&
              ctx.value.impact >= cc.impact.minValue && ctx.value.impact <= cc.impact.maxValue &&
              <span><FontAwesomeIcon icon="circle" color="darkgray"/>&nbsp;</span>}
            <small>{cc.category?.name}</small>
          </div>} />}
        </Tab>

        <Tab eventKey="measures" title={ProjectRiskMessage.PlanningOfMeasures.niceToString()}>
          <div className="row">
            <div className="col-sm-6">
              <EntityDetail ctx={ctx.subCtx(b => b.preventive)} onChange={() => {
                if (!ctx.value.corrective) {
                  ctx.value.selectedMeasure = ctx.value.preventive ? 'Preventive' : null;
                  ctx.value.modified = true;
                }
                forceUpdate();
              }}
                getComponent={ectx => <ProjectRiskMeasure ctx={ectx} riskCtx={ctx} isPreventive={true} />}
              />
              {!ctx.value.isNew && ctx.value.preventive && <SearchValueLine ctx={ctx} valueToken={ProjectRiskEntity.token(a => a.entity).expression<number>("PreventiveMeasureCost")} deps={[ctx.value]} />}

            </div>
            <div className="col-sm-6">
              <EntityDetail ctx={ctx.subCtx(b => b.corrective)} onChange={() => {
                if (!ctx.value.preventive) {
                  ctx.value.selectedMeasure = ctx.value.corrective ? 'Corrective' : null;
                  ctx.value.modified = true;
                }
                forceUpdate();
              }}
                getComponent={ectx => <ProjectRiskMeasure ctx={ectx} riskCtx={ctx} isPreventive={false} />}
              />
              {!ctx.value.isNew && ctx.value.corrective && <SearchValueLine ctx={ctx} valueToken={ProjectRiskEntity.token(a => a.entity).expression<number>("CorrectiveMeasureCost")} deps={[ctx.value]} />}
            </div>
          </div>
          <ValueLine ctx={ctx.subCtx(b => b.selectedMeasure)} readOnly={!ctx.value.preventive && !ctx.value.corrective} onChange={forceUpdate} />
        </Tab>

        {!ctx.value.isNew && (ctx.value.preventive || ctx.value.corrective) && ctx.value.selectedMeasure && < Tab eventKey="riskRegister" title={ProjectRiskMessage.MeasureEvaluation.niceToString()}>
          <div className="row">
            <div className="col-sm-6">
              <ValueLine ctx={ctx.subCtx(b => b.selectedMeasure)} readOnly />
            </div>
            <div className="col-sm-6">
              <SearchValueLine ctx={ctx} valueToken={ProjectRiskEntity.token(a => a.entity).expression<number>("CostOfMeasure")} deps={[ctx.value]} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-6">
              <fieldset>
                <legend>{ProjectRiskMessage.EvaluationBeforeMeasurments.niceToString()}</legend>
                <ValueLine ctx={ctx.subCtx(b => b.probability)} readOnly />
                <ValueLine ctx={ctx.subCtx(b => b.impact)} readOnly />
                <SearchValueLine ctx={ctx} valueToken={ProjectRiskEntity.token(a => a.entity).expression<number>("ImpactValue")} deps={[ctx.value]} />
                <SearchValueLine ctx={ctx} valueToken={ProjectRiskEntity.token(a => a.entity).expression<number>("RiskValue")} deps={[ctx.value]} />
              </fieldset>
            </div>
            <div className="col-sm-6">
              <fieldset>
                <legend>{ProjectRiskMessage.EvaluationByMeasuers.niceToString()}</legend>
                <ValueLine ctx={ctx.subCtx(b => b.measuredProbability)} />
                <ValueLine ctx={ctx.subCtx(b => b.measuredImpact)} />
                <SearchValueLine ctx={ctx} valueToken={ProjectRiskEntity.token(a => a.entity).expression<number>("MeasuredImpactValue")} deps={[ctx.value]} />
                <SearchValueLine ctx={ctx} valueToken={ProjectRiskEntity.token(a => a.entity).expression<number>("MeasuredRiskValue")} deps={[ctx.value]} />
              </fieldset>
              <ValueLine ctx={ctx.subCtx(b => b.priority)} />
            </div>
          </div>
        </Tab>}
        {!ctx.value.isNew && < Tab eventKey="assessmentHistory" title={ProjectRiskEntity.nicePropertyName(pr => pr.assessmentHistory)}>
          <EntityTable ctx={ctx.subCtx(pr => pr.assessmentHistory)} readOnly />

        </Tab>}

        {addAdditionalTabs(ctx.frame)}
      </Tabs>
    </div>

  );
}


