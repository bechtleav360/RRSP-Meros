import React, { useEffect, useState } from "react";
import { AutoLine, CheckboxLine, EntityDetail, EntityLine, EnumLine, FontAwesomeIcon, TextBoxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import {
  EvaluationValue, ObjectiveEntity, PlannedBudgetEntity, PlannedCapacityEntity, PortfolioDimensionScoreEmbedded, PortfolioEvaluationCriteriaEntity,
  PortfolioEvaluationCriteriaValueEmbedded, PortfolioEvaluationDimensionEntity, ProjectInitiationMessage, InitiationRequestEntity,
  PortfolioRelationshipEntity, ProjectInitRequestMessage,
  InitiationRequestType,
  InitiationRequestOperation
} from "../Meros.Portfolio";
import PortfolioHtmlEditor from "./PortfolioHtmlEditor";
import { useForceUpdate, useVersion } from "../../../Framework/Signum/React/Hooks";
import { DateTime } from 'luxon';
import { Finder } from "../../../Framework/Signum/React/Finder";
import { Color, Gradient } from "../../../Framework/Signum/React/Basics/Color";
import { mlistItemContext } from "@framework/TypeContext";
import { SearchControl, SearchValue, SearchValueLine } from "../../../Framework/Signum/React/Search";
import { MeetingProtocolEntity, ProtocolPointEntity } from "../../Meros.Protocol/Meros.Protocol";
import { FrameMessage, is, JavascriptMessage, MList, translated, getToString } from "@framework/Signum.Entities";
import { StakeholderEntity, StakeholderMessage } from "../../Meros.Stakeholder/Meros.Stakeholder";
import { CellContext, StakeholderMap } from "../../Meros.Stakeholder/Templates/StakeholderMap";
import './ProjectInitiationRequest.css';
import { ProjectRiskMixin } from "../../Meros.Risk/Meros.Risk";
import PortfolioRiskManagement from "./PortfolioRiskManagement";
import { PortfolioMessage } from "../../Meros.Project/Meros.Project";
import { Operations } from "../../../Framework/Signum/React/Operations";
import { WizardHeader } from "../../Meros.Project/Dashboard/WizardHeader";

export default function InitiationRequest(p: { ctx: TypeContext<InitiationRequestEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const [version, updateVersion] = useVersion();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 5;

  const steps = [
    { id: 1, label: "Stammdaten", title: "Stammdaten", description: "Erfassen Sie die grundlegenden Projektinformationen entsprechend der PMFlex-Methodik." },
    { id: 2, label: "Kontext", title: "Kontext", description: "Beschreiben Sie den projektspezifischen Kontext und die Rahmenbedingungen." },
    { id: 3, label: "Ressourcen & Budget", title: "Ressourcen und Budget", description: "Definieren Sie die finanziellen und personellen Ressourcen für das Projekt." },
    { id: 4, label: "Beziehungen", title: "Beziehungen", description: "Definieren Sie die Abhängigkeiten und Verbindungen zu anderen Projekten oder Systemen." },
    { id: 5, label: "Übersicht", title: "Übersicht", description: "Überprüfen Sie alle Eingaben und vervollständigen Sie die PMFlex-Projektdokumentation." }
  ];

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const ctxLbl = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 8 });

  const nextStep = () => {
    if (currentStep < totalSteps) {
      Operations.API.executeEntity(ctx.value, InitiationRequestOperation.Save).then(pack => {
        ctx.frame?.onReload(pack);
        setCurrentStep(currentStep + 1);
      })
    }
  };

  const previousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const goToStep = (step: number) => {
    if (step >= 1 && step <= totalSteps) {
      setCurrentStep(step);
    }
  };

  const getProgressPercentage = () => {
    if (currentStep === 1) return 0;
    // Calculate progress as a percentage of the available space between steps
    // The line spans from 35px to calc(100% - 35px), so we need to scale accordingly
    const progressRatio = (currentStep - 1) / (totalSteps - 1);
    const availableWidth = 100 - ((70 / window.innerWidth) * 100); // Account for step circle width
    return Math.min(progressRatio * availableWidth, availableWidth);
  };

  function renderCell(cc: CellContext, isNegative: boolean): React.ReactElement<any, string | React.JSXElementConstructor<any>> {
    return <SearchValue findOptions={{
      queryName: StakeholderEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: StakeholderEntity.token(a => a.domain), value: ctx.value },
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

  return (
    <div className="pmflex-wizard">
      {/* Progress Indicator */}
      <div className="pmflex-progress-container">
        {/* <div className="pmflex-progress-bar">
          <div className="pmflex-progress-line" style={{ width: `${getProgressPercentage()}%` }}></div>
          {steps.map((step) => (
            <div
              key={step.id}
              className={`pmflex-step ${currentStep === step.id ? 'active' : ''} ${currentStep > step.id ? 'completed' : ''}`}
              onClick={() => goToStep(step.id)}
            >
              <span>{currentStep > step.id ? '✓' : step.id}</span>
              <div className="pmflex-step-label">{step.label}</div>
            </div>
          ))}
        </div> */}
        <WizardHeader currentIndex={currentStep - 1} values={steps.map(a => a.label)} onStepClick={(index) =>goToStep(index+1) } />
      </div>

      {/* Wizard Content */}
      <div className="pmflex-wizard-content">
        {/* Step 1: Stammdaten */}
        <div className={`pmflex-step-content ${currentStep === 1 ? 'active' : ''}`}>
          <h2 className="pmflex-step-title">{steps[0].title}</h2>
          <p className="pmflex-step-description">{steps[0].description}</p>

          {(ctx.value.isNew || ctx.value.state == 'Draft') && (
            <button className={'btn btn-sm btn-outline-secondary mb-3'} onClick={e => {
              e.preventDefault();
              var p = ctx.value;
              p.title = 'Einführung eines E-Rechnungsstellungssystems';
              p.initiator = 'Anna Müller';
              p.organizationUnit = 'Finanzdirektion, Abteilung Interne Betriebsabläufe';
              p.owner = 'John Schmidt, Direktor der Finanzabteilung';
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
            }}>Sample data</button>
          )}

          <div className="pmflex-section-header">
            <div className="pmflex-section-title">Projekt-Grundlagen</div>
            <div className="pmflex-section-description">Definieren Sie die Basis-Eigenschaften des Projekts</div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctx.subCtx(r => r.title)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ProjectTitlePlaceholder.niceToString() }} />
            </div>
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(a => a.type)}
                valueHtmlAttributes={{ className: "pmflex-select" }}
                onChange={e => {
                  if (ctx.value.type != 'ProjectInsideProgram') {
                    ctx.value.assignedProgram = null;
                    ctx.value.modified = true;
                  }
                  forceUpdate();
                }}
              />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              {ctx.value.type == 'ProjectInsideProgram' ? <EntityLine ctx={ctx.subCtx(a => a.assignedProgram)}
                findOptions={{
                  queryName: InitiationRequestEntity,
                  filterOptions: [{ token: InitiationRequestEntity.token(a => a.type), value: InitiationRequestType.value('Program'), frozen: true }]
                }}
              /> : <EntityLine ctx={ctx.subCtx(a => a.portfolio)} readOnly />}
            </div>
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(a => a.version)} />
            </div>
          </div>

          <div className="pmflex-section-header">
            <div className="pmflex-section-title">Verantwortlichkeiten</div>
            <div className="pmflex-section-description">PMFlex-Rollen und Zuständigkeiten</div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(a => a.manager)} />
            </div>
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctx.subCtx(r => r.initiator)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.InitiatorPlaceholder.niceToString() }} />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctx.subCtx(r => r.organizationUnit)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.OrganizationUnitPlaceholder.niceToString() }} />
            </div>
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctx.subCtx(r => r.owner)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ProjectOwnerPlaceholder.niceToString() }} />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(r => r.dateOfRequest)}
                helpText={<small>{ProjectInitiationMessage.DateOfRequestPlaceholder.niceToString()}</small>} />
            </div>
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctx.subCtx(r => r.solutionProvider)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.SolutionProviderPlaceholder.niceToString() }} />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctx.subCtx(r => r.approvingAuthority)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ApprovingAuthorityPlaceholder.niceToString() }} />
            </div>
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(r => r.estimatedEffort)}
                helpText={<small>{ProjectInitiationMessage.EstimatedEffortPlaceholder.niceToString()}</small>} />
            </div>
          </div>

          <div className="pmflex-form-group">
            <TextBoxLine ctx={ctx.subCtx(r => r.estimatedEffortComment)}
              valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.EstimatedEffortPlaceholder.niceToString(), className: "pmflex-textarea" }} />
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(r => r.targetDeliveryDate)}
                helpText={<small>{ProjectInitiationMessage.TargetDeliveryDatePlaceholder.niceToString()}</small>} />
            </div>
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(r => r.typeOfDelivery)} valueHtmlAttributes={{ className: "pmflex-select" }} />
            </div>
          </div>

          {!ctx.value.isNew && <SearchControl showTitle="h4" findOptions={{
            queryName: ObjectiveEntity,
            filterOptions: [{ token: ObjectiveEntity.token(a => a.scope), value: ctx.value, frozen: true }]
          }} />}
        </div>

        {/* Step 2: Kontext */}
        <div className={`pmflex-step-content ${currentStep === 2 ? 'active' : ''}`}>
          <h2 className="pmflex-step-title">{steps[1].title}</h2>
          <p className="pmflex-step-description">{steps[1].description}</p>

          <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.contextSituation)}
            labelIcon={`(${ProjectInitiationMessage.BusinessNeedProblemOpportunity.niceToString()})`}
            placeholder={ProjectInitiationMessage.ContextSituationPlaceholder.niceToString()} />
          
          <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.legalBasis)} 
            placeholder={ProjectInitiationMessage.LegalBasisPlaceholder.niceToString()} />
          
          <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.outcomes)}
            labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
            placeholder={ProjectInitiationMessage.OutcomesPlaceholder.niceToString()} />
          
          <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.impact)}
            labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
            placeholder={ProjectInitiationMessage.ImpactPlaceholder.niceToString()} />
          
          <PortfolioHtmlEditor ctx={ctx.subCtx(r => r.successCriteria)} 
            placeholder={ProjectInitiationMessage.SuccessCriteriaPlaceholder.niceToString()} />
          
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

        {/* Step 3: Ressourcen & Budget */}
        <div className={`pmflex-step-content ${currentStep === 3 ? 'active' : ''}`}>
          <h2 className="pmflex-step-title">{steps[2].title}</h2>
          <p className="pmflex-step-description">{steps[2].description}</p>

          {!ctx.value.isNew && (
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
          )}
        </div>

        {/* Step 4: Beziehungen */}
        <div className={`pmflex-step-content ${currentStep === 4 ? 'active' : ''}`}>
          <h2 className="pmflex-step-title">{steps[3].title}</h2>
          <p className="pmflex-step-description">{steps[3].description}</p>

          {!ctx.value.isNew && (
            <>
              <SearchControl showTitle="h4" title={ProjectInitRequestMessage.Outgoing.niceToString()}
                findOptions={{
                  queryName: PortfolioRelationshipEntity,
                  filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.source), value: ctx.value, frozen: true }],
                }}
              />
              <SearchControl showTitle="h4" title={ProjectInitRequestMessage.Incoming.niceToString()}
                create={false}
                findOptions={{
                  queryName: PortfolioRelationshipEntity,
                  filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.target), value: ctx.value, frozen: true }],
                }}
              />

              {ctx.value.state != 'Draft' && <div className='mt-3'>
                <SearchControl
                  showTitle="h5"
                  hideFullScreenButton
                  create
                  findOptions={{
                    queryName: StakeholderEntity,
                    filterOptions: [{ token: StakeholderEntity.token(a => a.domain), value: ctx.value, frozen: true },]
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
              </div>}
            </>
          )}
        </div>

        {/* Step 5: Übersicht */}
        <div className={`pmflex-step-content ${currentStep === 5 ? 'active' : ''}`}>
          <h2 className="pmflex-step-title">{steps[4].title}</h2>
          <p className="pmflex-step-description">{steps[4].description}</p>

          {/* Project Summary */}
          <div className="pmflex-summary-card">
            <div className="pmflex-summary-header"><FontAwesomeIcon icon="file-pen" /> Projekt-Übersicht</div>
            <div className="pmflex-summary-grid">
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">Titel</div>
                <div className="pmflex-summary-value">{ctx.value.title || '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">Typ</div>
                <div className="pmflex-summary-value">{ctx.value.type || '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">Portfolio</div>
                <div className="pmflex-summary-value">{getToString(ctx.value.portfolio) || '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">Manager</div>
                <div className="pmflex-summary-value">{getToString(ctx.value.manager) || '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">Aufwand</div>
                <div className="pmflex-summary-value">{ctx.value.estimatedEffort ? `${ctx.value.estimatedEffort} PT` : '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">Zieltermin</div>
                <div className="pmflex-summary-value">{ctx.value.targetDeliveryDate || '-'}</div>
              </div>
            </div>
          </div>

          {!(ctx.value.isNew || ctx.value.state == "Draft" || ctx.value.state == "Requested") && (
            <div className="row">
              <div className="col-6">
                <ProjectEvaluationCriteria ctx={ctx} />
              </div>
              <div className="col-3"/>
              {!ctx.value.isNew && <div className="col-3">
                
                      <SearchValueLine ctx={ctxLbl} create findOptions={{
                        queryName: MeetingProtocolEntity,
                        filterOptions: [{ token: MeetingProtocolEntity.token(m => m.domain), value: ctx.value }]
                      }} />
                      <SearchValueLine ctx={ctxLbl} create findOptions={{
                        queryName: ProtocolPointEntity,
                        filterOptions: [
                          { token: ProtocolPointEntity.token(m => m.domain), value: ctx.value },
                          { token: ProtocolPointEntity.token(m => m.meetingProtocol).hasValue(), operation: 'DistinctTo', value: true },
                        ]
                      }} />
                
              </div>}
            </div>
          )}

          {!ctx.value.isNew && ctx.value.type == 'Program' && (
            <SearchControl findOptions={{
              queryName: InitiationRequestEntity,
              filterOptions: [{ token: InitiationRequestEntity.token(a => a.parentProgramInitiationRequest), value: ctx.value, frozen: true }],
              columnOptionsMode: "Remove",
              columnOptions: [
                { token: InitiationRequestEntity.token(a => a.portfolio) },
                { token: InitiationRequestEntity.token(a => a.assignedProject) },
              ]
            }} />
          )}
        </div>

        {/* Navigation */}
        <div className="pmflex-wizard-navigation">
          <button 
            className="pmflex-btn pmflex-btn-secondary" 
            onClick={previousStep} 
            disabled={currentStep === 1}
          >
            ← Zurück
          </button>
          <button 
            className="pmflex-btn pmflex-btn-primary" 
            onClick={nextStep}
            disabled={currentStep === totalSteps}
          >
            Weiter →
          </button>
        </div>
      </div>
    </div>
  );
}

function ProjectEvaluationCriteria(p: { ctx: TypeContext<InitiationRequestEntity> }) {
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

    <h4 className='mt-4' >{InitiationRequestEntity.nicePropertyName(r => r.totalScore)}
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

const criteriaValueColors = ['#cb4335', '#ca6f1e', '#f1c40f', '#80ff00', '#28b463'].map(a => {
  var c = Color.parse(a);

  return ({
    dark: c.lerp(.6, Color.Black).toString(),
    normal: c,
    light: c.lerp(.6, Color.White).toString(),
  })
});

const gradient = new Gradient(criteriaValueColors.map((c, i) => ({ value: 100 * i / 4, color: c.normal })));
