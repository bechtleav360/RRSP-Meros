import React, { useEffect, useState } from "react";
import { AutoLine, EntityLine, EnumLine, FontAwesomeIcon, TextBoxLine, TypeContext } from "@framework/Lines";
import { useAPI, useForceUpdate, useVersion } from "@framework/Hooks";
import { Finder } from "@framework/Finder";
import { Color, Gradient } from "@framework/Basics/Color";
import { mlistItemContext } from "@framework/TypeContext";
import { SearchControl, SearchValueLine } from "@framework/Search";
import { MeetingProtocolEntity, ProtocolPointEntity } from "../../../Meros.Protocol/Meros.Protocol";
import { is, JavascriptMessage, MList, translated, getToString, SearchMessage } from "@framework/Signum.Entities";
import { StakeholderAffectednessType, StakeholderEntity, StakeholderMessage } from "../../../Meros.Stakeholder/Meros.Stakeholder";
import { CellContext, StakeholderMap } from "../../../Meros.Stakeholder/Templates/StakeholderMap";
import './InitiationRequest.css';
import { EntityOperationContext, Operations } from "@framework/Operations";
import { WizardHeader } from "../../../Meros.Project/Dashboard/WizardHeader";
import { GoalEntity } from "../../../Meros.PlanningProject/PSC/Meros.PlanningProject.PSC";
import { getTypeInfo } from "@framework/Reflection";
import { InitiationRequestCustomProperties } from "./InitiationRequestCustomProperties";
import { LinkButton } from "@framework/Basics/LinkButton";
import { classes } from "@framework/Globals";
import renderLine from "@extensions/Signum.Chart/D3Scripts/Line";
import { Navigator } from "@framework/Navigator";
import { EvaluationValue, InitiationRequestEntity, InitiationRequestMessage, InitiationRequestOperation, InitiationRequestQuery, InitiationRequestState, PortfolioDimensionScoreEmbedded, PortfolioEvaluationCriteriaEntity, PortfolioEvaluationCriteriaValueEmbedded, PortfolioEvaluationDimensionEntity, ProjectInitiationMessage } from "../Meros.PortfolioExt.InitiationRequest";
import { InitiationRequestClient } from "../InitiationRequestClient";
import PortfolioHtmlEditor from "../../PortfolioHtmlEditor";
import { PlannedCapacityEntity } from "../../PlannedCapacity/Meros.PortfolioExt.PlannedCapacity";
import { PortfolioRelationshipEntity } from "../../PortfolioRelationship/Meros.PortfolioExt.PortfolioRelationship";
import { PlannedBudgetEntity } from "../../PlannedBudget/Meros.PortfolioExt.PlannedBudget";
import * as AppContext from '@framework/AppContext';
import { PortfolioEntity, ProgramEntity, ProjectEntity } from "../../../Meros.Project/Meros.Project";

export interface WizardStepInfo {
  id: number;
  title: React.ReactNode;
  description: React.ReactNode;
}

export function WizardStep({ steps, index, currentStep, children }: { steps: Map<number, WizardStepInfo>, index: number, currentStep: number, children: React.ReactNode }): React.ReactNode {
  const step = steps.get(index)!;

  if (step == null)
    return null;

  return (
    <div className={`pmflex-step-content${index == currentStep ? ' active' : ''}`}>
      <h2 className="pmflex-step-title">{step.title}</h2>
      <p className="pmflex-step-description">{step.description}</p>
      {children}
    </div>
  );
}


export default function InitiationRequest(p: { ctx: TypeContext<InitiationRequestEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const [version, updateVersion] = useVersion();
  const [currentStep, setCurrentStep] = useState(1);

  const parentDomain = p.ctx.value.parentDomain;
  const properties = useAPI(() => parentDomain && InitiationRequestClient.API.getCustomProperties(parentDomain), [parentDomain]);


  function cleanProperties() {
    if (properties == undefined)
      return;

    if (properties === null) {
      if (p.ctx.value.customProperties.length) {
        p.ctx.value.customProperties.clear();
        p.ctx.value.modified = true;
      }
    } else {
      var removed = p.ctx.value.customProperties.extract(cp => !properties.some(p => is(p, cp.element.property)));
      if (removed.length)
        p.ctx.value.modified = true;
    }
    forceUpdate();
  }

  useEffect(() => {
    if (properties) {
      cleanProperties();
    }
  }, [properties])


  useEffect(() => {
    if (p.ctx.value.isNew)
      setCurrentStep(1);
  }, [p.ctx.value.temporalId]);



  const steps: Map<number, WizardStepInfo> = [
    { id: 1, title: ProjectInitiationMessage.Basic.niceToString(), description: ProjectInitiationMessage.EnterTheBasicProjectInformationAccordingToThePMFlexMethodology.niceToString() },
    { id: 2, title: ProjectInitiationMessage.Context.niceToString(), description: ProjectInitiationMessage.DescribeTheProjectSpecificContextAndFrameworkConditions.niceToString() },
    { id: 3, title: ProjectInitiationMessage.ResscourceAndBudget.niceToString(), description: ProjectInitiationMessage.DefineTheFinancialAndHumanResourcesForTheProject.niceToString() },
    { id: 4, title: ProjectInitiationMessage.CustomProperties.niceToString(), description: ProjectInitiationMessage.CompleteTheCustomPropertiesRequiredByTheParentProgramOrProtfolio.niceToString() },
    { id: 5, title: ProjectInitiationMessage.Connections.niceToString(), description: ProjectInitiationMessage.DefineTheDependenciesAndConnectionsToOtherProjectsOrSystems.niceToString() },
    { id: 6, title: ProjectInitiationMessage.Overview.niceToString(), description: ProjectInitiationMessage.ReviewAllEntriesAndCompleteThePMFlexProjectDocumentation.niceToString() }
  ].filter(a => a.id < 5 || p.ctx.value.state != "Draft").toMap(a => a.id);

  const totalSteps = steps.size;

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const ctxLbl = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 8 });

  const ctxD = ctx.subCtx({
    readOnly: ctx.value.state != "Draft" ? true : undefined
  })

  const [stakeholderVersion, updateStakeHolderVersion] = useVersion();

  const stakeholdersDic = useAPI(() => ctx.value.isNew ? Promise.resolve(null) : Finder.getResultTableTyped({
    queryName: StakeholderEntity,
    includeDefaultFilters: false,
    groupResults: true,
    filterOptions: [
      { token: StakeholderEntity.token(a => a.domain), value: ctx.value.fromDomain },
      { token: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower), operation: "DistinctTo" },
      { token: StakeholderEntity.token(a => a.degreeOfAffectedness), operation: "DistinctTo" },
      { token: StakeholderEntity.token(a => a.typeOfAffectedness), operation: "DistinctTo" },
    ]
  }, {
    degreeOfInfluence: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower),
    degreeOfAffectedness: StakeholderEntity.token(a => a.degreeOfAffectedness),
    typeOfAffectedness: StakeholderEntity.token(a => a.typeOfAffectedness),
    count: StakeholderEntity.token().count(),
  }).then(list => list.groupToMap(a => `${a.typeOfAffectedness}-${a.degreeOfInfluence}-${a.typeOfAffectedness}`, a => a.count)), [ctx.value.isNew, stakeholderVersion]);

  const nextStep = async () => {
    if (currentStep < totalSteps) {
      if (ctx.value.state == "Draft") {
        await EntityOperationContext.fromTypeContext(ctx, InitiationRequestOperation.Save)?.defaultClick();
        setCurrentStep(currentStep + 1);
      } else {
        setCurrentStep(currentStep + 1);
      }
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

  function renderCell(cc: CellContext, typeOfAffectedness: StakeholderAffectednessType): React.ReactElement | undefined {

    var val = stakeholdersDic?.get(`${typeOfAffectedness}-${cc.influence}-${cc.affectedness}`);
    if (!val)
      return undefined;

    function handleClick() {
      const explore = Finder.explore({
        queryName: StakeholderEntity,
        includeDefaultFilters: false,
        filterOptions: [
          { token: StakeholderEntity.token(a => a.domain), value: ctx.value },
          { token: StakeholderEntity.token(a => a.degreeOfInfluenceOrPower), value: cc.influence },
          { token: StakeholderEntity.token(a => a.degreeOfAffectedness), value: cc.affectedness },
          { token: StakeholderEntity.token(a => a.typeOfAffectedness), value: typeOfAffectedness },
        ]
      });

      updateStakeHolderVersion();
    }

    return <div className="sf-pointer rounded-circle" onClick={handleClick} title={StakeholderEntity.nicePluralName()}
      style={{
        textAlign: "center",
        width: "25px",
        height: "25px",
        marginLeft: 'auto',
        marginRight: 'auto',
        border: "1px solid gray",
        backgroundColor: 'mintcream',
      }}><small>{val} </small></div>

  }


  return (
    <div className="pmflex-wizard">
      {/* Progress Indicator */}
      <div className="pmflex-progress-container" style={{ marginRight: ctx.value.state == "Draft" ? "10%" : undefined }}>
        <WizardHeader currentIndex={currentStep - 1} values={Array.from(steps.values()).map(a => a.title)} onStepClick={(index) => goToStep(index + 1)} />
      </div>
      {ctx.value.state == "Draft" && ctx.value.messageForRequester && <div className="alert alert-warning mb-5">
        <div className="pmflex-section-title text-warning">{ctx.niceName(a => a.messageForRequester)}</div>
        <div className="pmflex-section-description"><strong>{Navigator.renderLite(ctx.value.messageForRequesterFrom!)}:</strong> {ctx.value.messageForRequester}</div>
      </div>
      }


      <div className={classes("pmflex-status",
        ctx.value.state == "EvaluationFinished" || ctx.value.state == "InEvaluation" ? "text-info" :
          ctx.value.state == "Approved" ? "text-success" : ctx.value.state == "Declined" ? "text-danger" : undefined)}>
        {InitiationRequestState.niceToString(ctx.value.state)}
      </div>


      {/* Wizard Content */}
      <div className="pmflex-wizard-content">
        {/* Step 1: Stammdaten */}
        <WizardStep steps={steps} currentStep={currentStep} index={1}>
          <div className="pmflex-section-header">
            <div className="pmflex-section-title">{ProjectInitiationMessage.ProjectBasics.niceToString()}</div>
            <div className="pmflex-section-description">{ProjectInitiationMessage.DefineTheBasicPropertiesOfTheProject.niceToString()}</div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctxD.subCtx(r => r.title)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ProjectTitlePlaceholder.niceToString() }} />
            </div>
            <div className="pmflex-form-group">
              <EntityLine ctx={ctxD.subCtx(r => r.fromDomain)} readOnly />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <AutoLine ctx={ctx.subCtx(a => a.version)} />
            </div>
            <div className="pmflex-form-group">
              <EntityLine ctx={ctxD.subCtx(a => a.parentDomain)} mandatory="warning" onChange={forceUpdate}
                createOnFind={false}
                findOptions={{
                  queryName: InitiationRequestQuery.InitRequestParents,
                  includeDefaultFilters: false,

                  filterOptions: [
                    ProgramEntity.isLite(ctx.value.fromDomain) ? { token: "Type", value: PortfolioEntity.niceName() } : undefined,
                    {
                      pinned: { column: 0, label: SearchMessage.Search.niceToString(), active: "WhenHasValue", splitValue: true },
                      token: "Name",
                      operation: "Contains"
                    }
                  ],
                  orderOptions: [ /*For AutoComplete*/
                    { token: "Name", orderType: "Ascending" },
                  ]
                }} />
            </div>

          </div>

          <div className="pmflex-section-header">
            <div className="pmflex-section-title">{ProjectInitiationMessage.Responibilities.niceToString()}</div>
            <div className="pmflex-section-description">{ProjectInitiationMessage.PMFlexRolesAndResponsibilities.niceToString()}</div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <AutoLine ctx={ctxD.subCtx(a => a.manager)} />
            </div>
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctxD.subCtx(r => r.initiator)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.InitiatorPlaceholder.niceToString() }} />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctxD.subCtx(r => r.organizationUnit)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.OrganizationUnitPlaceholder.niceToString() }} />
            </div>
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctxD.subCtx(r => r.owner)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ProjectOwnerPlaceholder.niceToString() }} />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <AutoLine ctx={ctxD.subCtx(r => r.dateOfRequest)}
                helpText={<small>{ProjectInitiationMessage.DateOfRequestPlaceholder.niceToString()}</small>} />
            </div>
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctxD.subCtx(r => r.solutionProvider)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.SolutionProviderPlaceholder.niceToString() }} />
            </div>
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <TextBoxLine ctx={ctxD.subCtx(r => r.approvingAuthority)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ApprovingAuthorityPlaceholder.niceToString() }} />
            </div>
            <div className="pmflex-form-group">
              <AutoLine ctx={ctxD.subCtx(r => r.estimatedEffort)}
                helpText={<small>{ProjectInitiationMessage.EstimatedEffortPlaceholder.niceToString()}</small>} />
            </div>
          </div>

          <div className="pmflex-form-group">
            <TextBoxLine ctx={ctxD.subCtx(r => r.estimatedEffortComment)}
              valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.EstimatedEffortPlaceholder.niceToString(), className: "pmflex-textarea" }} />
          </div>

          <div className="pmflex-form-row">
            <div className="pmflex-form-group">
              <AutoLine ctx={ctxD.subCtx(r => r.targetDeliveryDate)}
                helpText={<small>{ProjectInitiationMessage.TargetDeliveryDatePlaceholder.niceToString()}</small>} />
            </div>
            <div className="pmflex-form-group">
              <AutoLine ctx={ctxD.subCtx(r => r.typeOfDelivery)} valueHtmlAttributes={{ className: "pmflex-select" }} />
            </div>
          </div>

          {!ctx.value.isNew && <SearchControl showTitle="h4" findOptions={{
            queryName: GoalEntity,
            filterOptions: [{ token: GoalEntity.token(a => a.domain), value: ctx.value.fromDomain, frozen: true }]
          }} />}
        </WizardStep>

        {/* Step 2: Kontext */}
        <WizardStep steps={steps} currentStep={currentStep} index={2}>
          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.contextSituation)}
            labelIcon={`(${ProjectInitiationMessage.BusinessNeedProblemOpportunity.niceToString()})`}
            placeholder={ProjectInitiationMessage.ContextSituationPlaceholder.niceToString()} />

          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.legalBasis)}
            placeholder={ProjectInitiationMessage.LegalBasisPlaceholder.niceToString()} />

          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.outcomes)}
            labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
            placeholder={ProjectInitiationMessage.OutcomesPlaceholder.niceToString()} />

          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.impact)}
            labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
            placeholder={ProjectInitiationMessage.ImpactPlaceholder.niceToString()} />

          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.successCriteria)}
            placeholder={ProjectInitiationMessage.SuccessCriteriaPlaceholder.niceToString()} />

          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.assumptions)}
            labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
            placeholder={ProjectInitiationMessage.AssumptionsPlaceholder.niceToString()} />

          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.constraints)}
            labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
            placeholder={ProjectInitiationMessage.ConstraintsPlaceholder.niceToString()} />

          <PortfolioHtmlEditor ctx={ctxD.subCtx(r => r.risks)}
            labelIcon={`(${ProjectInitiationMessage.HighLevel.niceToString()})`}
            placeholder={ProjectInitiationMessage.RisksPlaceholder.niceToString()} />
        </WizardStep>

        {/* Step 3: Ressourcen & Budget */}
        <WizardStep steps={steps} currentStep={currentStep} index={3}>
          {!ctx.value.isNew && (
            <div className="row">
              <div className="col-sm-6">
                <SearchControl showTitle="h4" findOptions={{
                  queryName: PlannedBudgetEntity,
                  filterOptions: [{ token: PlannedBudgetEntity.token(a => a.domain), value: ctx.value.fromDomain, frozen: true }],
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
                  filterOptions: [{ token: PlannedCapacityEntity.token(a => a.domain), value: ctx.value.fromDomain, frozen: true }],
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
        </WizardStep>

        {/* Step 4: Custom Properties */}
        <WizardStep steps={steps} currentStep={currentStep} index={4}>
          {
            parentDomain == null ?
              <div className="pmflex-section-header">
                <div className="pmflex-section-title text-warning"><FontAwesomeIcon icon="hand" /> {ProjectInitiationMessage.NoParentDomainSelected.niceToString()}</div>
                <div className="pmflex-section-description">{ProjectInitiationMessage.PleaseSelectTheParentDomainToRevealTheCustomProperties.niceToString()}</div>
              </div>
              :
              properties == undefined ?
                <div className="pmflex-section-header">
                  <div className="pmflex-section-title">{JavascriptMessage.loading.niceToString()}</div>
                </div>
                :
                properties.length == 0 ?
                  <div className="pmflex-section-header">
                    <div className="pmflex-section-title text-success"><FontAwesomeIcon icon="check" /> {ProjectInitiationMessage.NoCustomProperties.niceToString()}</div>
                    <div className="pmflex-section-description">
                      {
                        ProjectInitiationMessage.TheParent01DefinesNoCustomProperties_G.niceToString()
                          .forGenderAndNumber(getTypeInfo(ctx.value.parentDomain!.EntityType).gender)
                          .formatHtml(getTypeInfo(ctx.value.parentDomain!.EntityType).niceName, <strong>{getToString(ctx.value.parentDomain)}</strong>)
                      }
                    </div>
                  </div> :

                  <div>
                    <InitiationRequestCustomProperties ctx={ctxD} properties={properties} />
                  </div>

          }
        </WizardStep>


        {/* Step 5: Beziehungen */}
        <WizardStep steps={steps} currentStep={currentStep} index={5}>
          {!ctx.value.isNew && (
            <>
              <SearchControl showTitle="h4" title={InitiationRequestMessage.Outgoing.niceToString()}
                findOptions={{
                  queryName: PortfolioRelationshipEntity,
                  filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.source), value: ctx.value.fromDomain, frozen: true }],
                }}
              />
              <SearchControl showTitle="h4" title={InitiationRequestMessage.Incoming.niceToString()}
                create={false}
                findOptions={{
                  queryName: PortfolioRelationshipEntity,
                  filterOptions: [{ token: PortfolioRelationshipEntity.token(a => a.target), value: ctx.value.fromDomain, frozen: true }],
                }}
              />

              {ctx.value.state != 'Draft' && <div className='mt-3'>
                <SearchControl
                  showTitle="h5"
                  hideFullScreenButton
                  create
                  findOptions={{
                    queryName: StakeholderEntity,
                    filterOptions: [{ token: StakeholderEntity.token(a => a.domain), value: ctx.value.fromDomain, frozen: true },]
                  }}
                  onSearch={() => updateVersion()}
                />
                <br />
                <div className="row">
                  <div className="col-xl-6 text-center">
                    <h3>{StakeholderMessage.PositiveStakeholders.niceToString()}</h3>
                    <StakeholderMap isNegative={false} cellContent={cc => renderCell(cc, "Positive")} />
                  </div>
                  <div className="col-xl-6 text-center">
                    <h3>{StakeholderMessage.NegativeStakeholders.niceToString()}</h3>
                    <StakeholderMap isNegative={true} cellContent={cc => renderCell(cc, "Negative")} />
                  </div>
                </div>
              </div>}
            </>
          )}
        </WizardStep>

        {/* Step 6: Übersicht */}
        <WizardStep steps={steps} currentStep={currentStep} index={6}>
          {/* Project Summary */}
          <div className="pmflex-summary-card">
            <div className="pmflex-summary-header"><FontAwesomeIcon aria-hidden="true" icon="file-pen" /> {ProjectInitiationMessage.ProjectOverview.niceToString()}</div>
            <div className="pmflex-summary-grid">
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">{ProjectInitiationMessage.Title.niceToString()}</div>
                <div className="pmflex-summary-value">{ctx.value.title || '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">{ProjectInitiationMessage.Portfolio.niceToString()}</div>
                <div className="pmflex-summary-value">{getToString(ctx.value.parentDomain) || '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">{ProjectInitiationMessage.Manager.niceToString()}</div>
                <div className="pmflex-summary-value">{getToString(ctx.value.manager) || '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">{ProjectInitiationMessage.Effort.niceToString()}</div>
                <div className="pmflex-summary-value">{ctx.value.estimatedEffort ? `${ctx.value.estimatedEffort} PT` : '-'}</div>
              </div>
              <div className="pmflex-summary-item">
                <div className="pmflex-summary-label">{ProjectInitiationMessage.DeliveryDate.niceToString()}</div>
                <div className="pmflex-summary-value">{ctx.value.targetDeliveryDate || '-'}</div>
              </div>
            </div>
          </div>

          {!(ctx.value.isNew || ctx.value.state == "Draft" || ctx.value.state == "Requested") && (
            <div className="row">
              <div className="col-6">
                <ProjectEvaluationCriteria ctx={ctx} />
              </div>
              <div className="col-3" />
              {!ctx.value.isNew && <div className="col-3">

                <SearchValueLine ctx={ctxLbl} create findOptions={{
                  queryName: MeetingProtocolEntity,
                  filterOptions: [{ token: MeetingProtocolEntity.token(m => m.domain), value: ctx.value.fromDomain }]
                }} />
                <SearchValueLine ctx={ctxLbl} create findOptions={{
                  queryName: ProtocolPointEntity,
                  filterOptions: [
                    { token: ProtocolPointEntity.token(m => m.domain), value: ctx.value.fromDomain },
                    { token: ProtocolPointEntity.token(m => m.meetingProtocol).hasValue(), operation: 'DistinctTo', value: true },
                  ]
                }} />

              </div>}
            </div>
          )}
        </WizardStep>

        {/* Navigation */}
        <div className="pmflex-wizard-navigation">
          <div>{currentStep > 1 && <button
            type="button"
            className="pmflex-btn pmflex-btn-secondary"
            onClick={previousStep}>
            <FontAwesomeIcon icon="arrow-left" /> {ProjectInitiationMessage.Back.niceToString()}
          </button>
          }</div>
          <div>
            {currentStep < totalSteps && <button
              type="button"
              className="pmflex-btn pmflex-btn-primary"
              onClick={nextStep}>
              {ProjectInitiationMessage.Next.niceToString()} <FontAwesomeIcon icon={"arrow-right"} />
            </button>
            }
          </div>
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
    {scores.map(d => dicCriteriaValues.get(d.value.dimension.id)! && <EvaluationDimentions key={d.value.dimension.id}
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
      {p.scoreCtx.value.score != null && <span className='rounded-circle partial-score' style={{
        color: color?.lerp(.6, Color.Black).toString(),
        backgroundColor: color?.lerp(.6, Color.White).toString(),
      }}>{p.scoreCtx.value.score}
      </span>}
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

