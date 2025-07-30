import React, { useEffect } from "react";
import { AutoLine, CheckboxLine, EntityDetail, EntityLine, EnumLine, FontAwesomeIcon, TextBoxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import {
  EvaluationValue, ObjectiveEntity, PlannedBudgetEntity, PlannedCapacityEntity, PortfolioDimensionScoreEmbedded, PortfolioEvaluationCriteriaEntity,
  PortfolioEvaluationCriteriaValueEmbedded, PortfolioEvaluationDimensionEntity, ProjectInitiationMessage, ProjectInitiationRequestEntity,
  PortfolioRelationshipEntity, PortfolioMessage,
  ProjectInitRequestMessage
} from "../Meros.Portfolio";
import PortfolioHtmlEditor from "./PortfolioHtmlEditor";
import { useForceUpdate, useVersion } from "../../../Framework/Signum/React/Hooks";
import { DateTime } from 'luxon';
import { Finder } from "../../../Framework/Signum/React/Finder";
import { Color, Gradient } from "../../../Framework/Signum/React/Basics/Color";
import { mlistItemContext } from "@framework/TypeContext";
import { SearchControl, SearchValue, SearchValueLine } from "../../../Framework/Signum/React/Search";
import { MeetingProtocolEntity, ProtocolPointEntity } from "../../Meros.Protocol/Meros.Protocol";
import { Tabs, Tab } from 'react-bootstrap';
import { FrameMessage, is, JavascriptMessage, MList, translated } from "@framework/Signum.Entities";
import { StakeholderEntity, StakeholderMessage } from "../../Meros.Stakeholder/Meros.Stakeholder";
import { CellContext, StakeholderMap } from "../../Meros.Stakeholder/Templates/StakeholderMap";
import './ProjectInitiationRequest.css';
import { ProjectType } from "../../Meros.Project/Meros.Project";
import { ProjectRiskMixin } from "../../Meros.Risk/Meros.Risk";
import PortfolioRiskManagement from "./PortfolioRiskManagement";

export default function ProjectInitiationRequest(p: { ctx: TypeContext<ProjectInitiationRequestEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const [version, updateVersion] = useVersion();

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const ctxLbl = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 8 });

  return (
    <div>
      <Tabs id="appTabs" defaultActiveKey={"main"} mountOnEnter unmountOnExit>
        <Tab eventKey="main" title={FrameMessage.Main.niceToString()} >
          {(ctx.value.isNew || ctx.value.state == 'Draft') && <button className={'btn btn-sm btn-outline-secondary'} onClick={e => {
            e.preventDefault();
            var p = ctx.value;
            p.projectTitle = 'Einführung eines E-Rechnungsstellungssystems';
            p.initiator = 'Anna Müller';
            p.organizationUnit = 'Finanzdirektion, Abteilung Interne Betriebsabläufe';
            p.projectOwner = 'John Schmidt, Direktor der Finanzabteilung';
            p.dateOfRequest = DateTime.now().toISODate();
            p.solutionProvider = 'IT-Abteilung – Einheit für Anwendungsentwicklung';
            p.approvingAuthority = 'Exekutivrat – Ausschuss für operative Tätigkeiten';
            p.estimatedEffort = 850;
            p.estimatedEffortComment = 'Anwendungsentwicklung';
            p.targetDeliveryDate = DateTime.now().plus({ 'month': 15 }).toISODate();
            p.typeOfDelivery = 'InHouse';
            p.contextSituation = 'Die derzeitige Rechnungsbearbeitung erfolgt manuell, papierbasiert und ist zeitaufwändig. Die Notwendigkeit zur Einhaltung der EU-Richtlinie 2014/55/EU über die elektronische Rechnungsstellung bietet eine Chance zur Modernisierung und Optimierung des Rechnungsprozesses der Finanzdirektion, zur Fehlerreduktion und zur Verbesserung der Bearbeitungszeiten.';
            p.legalBasis = 'Die EU-Richtlinie 2014/55/EU verpflichtet öffentliche Verwaltungen zum Empfang und zur Verarbeitung elektronischer Rechnungen. Im Einklang mit der Digitalstrategie 2025 der Organisation.';
            p.outcomes = 'Eine voll funktionsfähige E-Rechnungsplattform, integriert mit ERP-Systemen';
            p.impact = 'Intern: Verbesserte Effizienz und reduzierte Arbeitsbelastung in der Buchhaltungsabteilung; höhere Mitarbeiterzufriedenheit.' +
              'Extern: Verbesserte Erfahrung für Lieferanten und Anbieter; Einhaltung der EU-Vorschriften stärkt die Glaubwürdigkeit.';
            p.successCriteria = 'Live-Betrieb bis März 2026\nIntegration mit dem ERP ohne größere Störungen abgeschlossen';
            p.assumptions = "- APIs sind zugänglich\n- Schlüsselpersonal ist verfügbar\n- EU-Vorschriften bleiben stabil";
            p.constraints = "- Budget von 180.000 €\n- Muss mit dem Haushaltsjahr abgestimmt sein\n- Keine Änderungen am ERP-Kernsystem";
            p.risks = "- Verzögerungen beim ERP-Anbieter\n- Widerstand der Endbenutzer\n- Änderungen der Vorschriften";
            p.modified = true;
            forceUpdate();
          }}>Sample data</button>}

          <div className="row">
            <div className="col-sm-8">
              <div className="row">
                <div className="col-sm-6">
                  <TextBoxLine ctx={ctx.subCtx(r => r.projectTitle)}
                    valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ProjectTitlePlaceholder.niceToString() }} />
                </div>
                <div className="col-sm-2">
                  <AutoLine ctx={ctx.subCtx(a => a.type)}
                    onChange={e => {
                      if (ctx.value.type != 'ProjectInsideProgram') {
                        ctx.value.program = null;
                        ctx.value.modified = true;
                      }
                      forceUpdate();
                    }}
                  />
                </div>
                <div className="col-sm-4">
                  {ctx.value.type == 'ProjectInsideProgram' ? <EntityLine ctx={ctx.subCtx(a => a.program)}
                    findOptions={{
                      queryName: ProjectInitiationRequestEntity,
                      filterOptions: [
                        { token: ProjectInitiationRequestEntity.token(a => a.type), value: ProjectType.value('Program'), frozen: true }
                      ]
                    }}
                  /> : <EntityLine ctx={ctx.subCtx(a => a.portfolio)} readOnly />}
                </div>
              </div>
              <div className="row">
                <div className="col-sm-3">
                  <AutoLine ctx={ctx.subCtx(a => a.version)} />
                </div>
                <div className="col-sm-3">
                  <AutoLine ctx={ctx.subCtx(a => a.projectManager)} />
                </div>
                <div className="col-sm-3">
                  <AutoLine ctx={ctx.subCtx(a => a.state)} readOnly />
                </div>
                <div className="col-sm-3">
                 
                </div>
              </div>
              {!ctx.value.isNew && <div className="row">
                <div className="col-sm-3">
                  <SearchValueLine ctx={ctxLbl} create findOptions={{
                    queryName: MeetingProtocolEntity,
                    filterOptions: [{ token: MeetingProtocolEntity.token(m => m.project), value: ctx.value }]
                  }} />
                </div>
                <div className="col-sm-3">
                  <SearchValueLine ctx={ctxLbl} create findOptions={{
                    queryName: ProtocolPointEntity,
                    filterOptions: [
                      { token: ProtocolPointEntity.token(m => m.project), value: ctx.value },
                      { token: ProtocolPointEntity.token(m => m.meetingProtocol).hasValue(), operation: 'DistinctTo', value: true },
                    ]
                  }} />
                </div>
              </div>}

              <div className="row">
                <div className="col-sm-6">
                  <TextBoxLine ctx={ctx.subCtx(r => r.initiator)}
                    valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.InitiatorPlaceholder.niceToString() }} />
                </div>
                <div className="col-sm-6">
                  <TextBoxLine ctx={ctx.subCtx(r => r.organizationUnit)}
                    valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.OrganizationUnitPlaceholder.niceToString() }} />
                </div>
              </div>
              <div className="row">
                <div className="col-sm-6">
                  <TextBoxLine ctx={ctx.subCtx(r => r.projectOwner)}
                    valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ProjectOwnerPlaceholder.niceToString() }} />
                </div>
                <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(r => r.dateOfRequest)}
                    helpText={<small>{ProjectInitiationMessage.DateOfRequestPlaceholder.niceToString()}</small>} />
                </div>
              </div>
              <div className="row">
                <div className="col-sm-6">
                  <TextBoxLine ctx={ctx.subCtx(r => r.solutionProvider)}
                    valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.SolutionProviderPlaceholder.niceToString() }} />
                </div>
                <div className="col-sm-6">
                  <TextBoxLine ctx={ctx.subCtx(r => r.approvingAuthority)}
                    valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ApprovingAuthorityPlaceholder.niceToString() }} />
                </div>
              </div>
              <div className="row">
                <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(r => r.estimatedEffort)}
                    helpText={<small>{ProjectInitiationMessage.EstimatedEffortPlaceholder.niceToString()}</small>} />
                </div>
                <div className="col-sm-6">
                  <TextBoxLine ctx={ctx.subCtx(r => r.estimatedEffortComment)}
                    valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.EstimatedEffortPlaceholder.niceToString() }} />
                </div>
              </div>
              <div className="row">
                <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(r => r.targetDeliveryDate)}
                    helpText={<small>{ProjectInitiationMessage.TargetDeliveryDatePlaceholder.niceToString()}</small>} />
                </div>
                <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(r => r.typeOfDelivery)} />
                </div>
              </div>
              {!ctx.value.isNew && <SearchControl showTitle="h4" findOptions={{
                queryName: ObjectiveEntity,
                filterOptions: [{ token: ObjectiveEntity.token(a => a.scope), value: ctx.value, frozen: true }]
              }} />
              }

              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.contextSituation)}
                labelIcon={`(${ProjectInitiationMessage.BusinessNeedProblemOpportunity.niceToString()})`}
                placeholder={ProjectInitiationMessage.ContextSituationPlaceholder.niceToString()} />
              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.legalBasis)} placeholder={ProjectInitiationMessage.LegalBasisPlaceholder.niceToString()} />
              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.outcomes)}
                labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
                placeholder={ProjectInitiationMessage.OutcomesPlaceholder.niceToString()} />
              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.impact)}
                labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
                placeholder={ProjectInitiationMessage.ImpactPlaceholder.niceToString()} />
              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.successCriteria)} placeholder={ProjectInitiationMessage.SuccessCriteriaPlaceholder.niceToString()} />
              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.assumptions)}
                labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
                placeholder={ProjectInitiationMessage.AssumptionsPlaceholder.niceToString()} />
              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.constraints)}
                labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
                placeholder={ProjectInitiationMessage.ConstraintsPlaceholder.niceToString()} />
              <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.risks)}
                labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
                placeholder={ProjectInitiationMessage.RisksPlaceholder.niceToString()} />
            </div>
            {!(ctx.value.isNew || ctx.value.state == "Draft" || ctx.value.state == "Requested") && <div className="col-sm-4">
              <ProjectEvaluationCriteria ctx={ctx} />
            </div>}
          </div>
        </Tab>
        {!ctx.value.isNew && ctx.value.type == 'Program' && <Tab eventKey="components" title={<span>{PortfolioMessage.Components.niceToString()} <SearchValue findOptions={{
          queryName: ProjectInitiationRequestEntity,
          filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.program), value: ctx.value, frozen: true }]
        }} /></span>}>
          <SearchControl findOptions={{
            queryName: ProjectInitiationRequestEntity,
            filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.program), value: ctx.value, frozen: true }],
            columnOptionsMode: "Remove",
            columnOptions: [
              { token: ProjectInitiationRequestEntity.token(a => a.portfolio) },
              { token: ProjectInitiationRequestEntity.token(a => a.program) },
            ]
          }} />
        </Tab>}
       
        {!ctx.value.isNew && <Tab eventKey="resouce" title={PortfolioMessage.ResourcesAndBudget.niceToString()} >

          <div className="row">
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
          </div>
        </Tab>}

        {!ctx.value.isNew && <Tab eventKey="relationshops" title={ProjectInitRequestMessage.Relationships.niceToString()}>
          <SearchControl showTitle="h4" title={ProjectInitRequestMessage.Outgoing.niceToString()} findOptions={{
            queryName: PortfolioRelationshipEntity,
            filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.source), value: ctx.value, frozen: true }],
          }} />
          <SearchControl showTitle="h4" title={ProjectInitRequestMessage.Incomming.niceToString()} findOptions={{
            queryName: PortfolioRelationshipEntity,
            filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.target), value: ctx.value, frozen: true }],
          }} />
          {/*<EntityDetail ctx={ctx.subCtx(ProjectRiskMixin).subCtx(p => p.riskManagement)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()}*/}
          {/*  getComponent={rctx => {*/}
          {/*    return (*/}
          {/*      <div style={{ overflowX: 'hidden' }}>*/}
          {/*        <div className="row">*/}
          {/*          <div className="col-sm-6">*/}
          {/*            <AutoLine ctx={rctx.subCtx(a => a.riskManager)} />*/}
          {/*            <AutoLine ctx={rctx.subCtx(a => a.projectOverallValue)} />*/}
          {/*          </div>*/}
          {/*          <div className="col-sm-6">*/}
          {/*            <AutoLine ctx={rctx.subCtx(a => a.riskCategoryTable)} mandatory />*/}
          {/*            <AutoLine ctx={rctx.subCtx(a => a.chanceCategoryTable)} mandatory />*/}
          {/*          </div>*/}
          {/*        </div>*/}
          {/*      </div>*/}
          {/*    );*/}
          {/*  }}*/}
          {/*/>*/}
          {/*{!ctx.value.isNew && <PortfolioRiskManagement portfolio={ctx.value} />}*/}
        </Tab>}

        {!ctx.value.isNew && ctx.value.state != 'Draft' && <Tab eventKey="stakeholder" title={StakeholderEntity.nicePluralName()} >
          <div className='mt-3'>
            <SearchControl
              showTitle="h5"
              hideFullScreenButton
              create
              findOptions={{
                queryName: StakeholderEntity,
                filterOptions: [{ token: StakeholderEntity.token(a => a.owner), value: ctx.value, frozen: true },]
              }}
              onSearch={() => updateVersion()}
            />
            <br />
            <div className="row">
              <div className="col-xl-6 text-center">
                <h3>{StakeholderMessage.PositiveStakeholders.niceToString()}</h3>
                <StakeholderMap isNegative={false} cellContent={cc => renderCell(cc, false)} />
              </div>
              <div className="col-xl-6 text-center">
                <h3>{StakeholderMessage.NegativeStakeholders.niceToString()}</h3>
                <StakeholderMap isNegative={true} cellContent={cc => renderCell(cc, true)} />
              </div>
            </div>
          </div>
        </Tab>}
      </Tabs>
    </div>
  );

  function renderCell(cc: CellContext, isNegative: boolean): React.ReactElement<any, string | React.JSXElementConstructor<any>> {
    return <SearchValue findOptions={{
      queryName: StakeholderEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: StakeholderEntity.token(a => a.owner), value: ctx.value },
        { token: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower), value: cc.influence },
        { token: StakeholderEntity.token(a => a.degreeOfAffectedness), value: cc.affectedness },
        { token: StakeholderEntity.token(a => a.typeOfAffectedness), value: isNegative ? "Negative" : "Positive" },
      ]
    }}
      isLink
      onRender={(val, controller) => val > 0 ? <div className="sf-pointer rounded-circle" onClick={controller.handleClick} title={StakeholderEntity.nicePluralName()}
        style={{
          textAlign: "center",
          width: "25px",
          height: "25px",
          marginLeft: 'auto',
          marginRight: 'auto',
          border: "1px solid gray",
          backgroundColor: 'mintcream',
        }}><small>{val} </small></div> : undefined} />;
  }

}

const criteriaValueColors = ['#cb4335', '#ca6f1e', '#f1c40f', '#80ff00', '#28b463'].map(a => {
  var c = Color.parse(a);

  return ({
    dark: c.lerp(.6, Color.Black).toString(),
    normal: c,
    light: c.lerp(.6, Color.White).toString(),
  })
});

const gradient = new Gradient(criteriaValueColors.map((c, i) => ({ value: 100 * i / 4, color: c.normal })));

function ProjectEvaluationCriteria(p: { ctx: TypeContext<ProjectInitiationRequestEntity> }) {
  const forceUpdate = useForceUpdate();
  const dicDimensionsMaster = Finder.useFetchEntities({ queryName: PortfolioEvaluationDimensionEntity, }, [])?.toMapDistinct(a => a.id);
  const color = p.ctx.value.totalScore == null ? null : gradient.getColor(p.ctx.value.totalScore);

  function mlistItemContextWithReadonly<T>(ctx: TypeContext<MList<T>>) {
    const readonly = ctx.binding.getIsReadonly();

    if (readonly)
      ctx = ctx.subCtx({ readOnly: true });

    return mlistItemContext(ctx);
  }

  const scores = mlistItemContextWithReadonly(p.ctx.subCtx(a => a.evaluationDimensionScores));
  const dicCriteriaValues = mlistItemContextWithReadonly(p.ctx.subCtx(a => a.evaluationCriteriaValues, { formSize: "xs" })).groupToMap(a => a.value.dimension.id);
  if (dicDimensionsMaster === undefined || dicCriteriaValues === undefined)
    return JavascriptMessage.loading.niceToString();

  function recalculateTotalScore() {
    p.ctx.value.totalScore = scores.some(a => a.value.score == null) ? null :
      Math.round(scores.sum(a => a.value.score! * dicDimensionsMaster!.get(a.value.dimension.id)!.weight) / Array.from(dicDimensionsMaster!.values()).sum(a => a.weight));
    p.ctx.value.modified = true;
    forceUpdate();
  }

  return <div>
    {scores.map(d => <EvaluationDimentions key={d.value.dimension.id}
      scoreCtx={d} critCtxs={dicCriteriaValues.get(d.value.dimension.id)!} dim={dicDimensionsMaster.get(d.value.dimension.id)!}
      onChange={recalculateTotalScore}
    />)}

    <h4 className='mt-4' >{ProjectInitiationRequestEntity.nicePropertyName(r => r.totalScore)}
      {p.ctx.value.totalScore && <span className='rounded-circle partial-score' style={{
        color: color?.lerp(.6, Color.Black).toString(),
        backgroundColor: color?.lerp(.6, Color.White).toString(),
      }}>{p.ctx.value.totalScore}
      </span>}
    </h4 >
  </div>;
}

function EvaluationDimentions(p: {
  scoreCtx: TypeContext<PortfolioDimensionScoreEmbedded>,
  critCtxs: TypeContext<PortfolioEvaluationCriteriaValueEmbedded>[],
  dim: PortfolioEvaluationDimensionEntity,
  onChange: () => void,
}) {
  const criteriaPairs = p.critCtxs.map(ctx => ({
    ctx,
    criteria: p.dim.evaluationCriterias.single(a => is(a.element, ctx.value.criteria)).element
  }));

  function recalculateScore() {
    var values = EvaluationValue.values();
    var criteriaValues = criteriaPairs.some(c => c.ctx.value.value == null) ? null :
      criteriaPairs.sum(pair =>
        (pair.criteria.reverse ? (4 - values.indexOf(pair.ctx.value.value!)) : values.indexOf(pair.ctx.value.value!)) * pair.criteria.weight);
    p.scoreCtx.value.score = criteriaValues == null ? null : Math.round((100 * criteriaValues) / (4 * criteriaPairs.sum(c => c.criteria.weight)));
    p.scoreCtx.value.modified = true;
    p.onChange();
  }

  const color = p.scoreCtx.value.score == null ? null : gradient.getColor(p.scoreCtx.value.score);

  return <div>
    <h5 className='mb-3 mt-4' title={translated(p.dim, a => a.description) ?? ''} >{translated(p.dim, a => a.name)}
      {p.scoreCtx.value.score != null ? <span className='rounded-circle partial-score' style={{
        color: color?.lerp(.6, Color.Black).toString(),
        backgroundColor: color?.lerp(.6, Color.White).toString(),
      }}>{p.scoreCtx.value.score}
      </span> :
        <a href="#" className="ms-2 partial-score" onClick={e => {
          e.preventDefault();
          p.critCtxs.forEach(a => {
            a.value.value ??= EvaluationValue.values()[Math.floor(Math.random() * EvaluationValue.values().length)];
            a.value.modified = true;
          });

          recalculateScore();
        }}>
          <FontAwesomeIcon icon="wand-magic" />
        </a>
      }
    </h5 >

    {criteriaPairs.filter(a => !a.criteria.subCategory).map(pair => <div className="row ms-2 mt-1" key={pair.criteria.id}>
      <div className="col-sm-8 small" title={translated(pair.criteria, a => a.description) ?? ''}> {translated(pair.criteria, a => a.name)} </div>
      <div className="col-sm-4"> <EvaluationCriteria ctx={pair.ctx} criteria={pair.criteria} onChange={recalculateScore} /> </div>
    </div>)}
    {criteriaPairs.filter(a => a.criteria.subCategory).groupBy(c => c.criteria.subCategory).map(c =>
      <div>
        <h6 key={c.key} className='ms-2 mb-2 mt-2 fw-bold'>{c.key}</h6>
        {c.elements.map(pair => <div className="row ms-2" key={pair.criteria.id}>
          <div className="col-sm-8 small" title={translated(pair.criteria, a => a.description) ?? ''}> {translated(pair.criteria, a => a.name)} </div>
          <div className="col-sm-4"> <EvaluationCriteria ctx={pair.ctx} criteria={pair.criteria} onChange={recalculateScore} /> </div>
        </div>)}
      </div>)}
  </div>;
}

function EvaluationCriteria(p: {
  ctx: TypeContext<PortfolioEvaluationCriteriaValueEmbedded>,
  criteria: PortfolioEvaluationCriteriaEntity,
  onChange: () => void
}) {

  var values = EvaluationValue.values();

  return <EnumLine ctx={p.ctx.subCtx(a => a.value)} formGroupStyle={'None'}
    onChange={p.onChange}
    onRenderDropDownListItem={e => {

      const color = e.value == null ? undefined :
        p.criteria.reverse ?
          criteriaValueColors[4 - values.indexOf(e.value)] :
          criteriaValueColors[values.indexOf(e.value)];

      return (
        <div className='px-1' style={{
          background: color?.light,
          color: color?.dark,
        }}>
          <small>{e.label}</small>
        </div>
      );
    }
    }
  />;
}
