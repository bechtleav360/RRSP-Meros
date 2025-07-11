import React, { useEffect } from "react";
import { AutoLine, TextBoxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioEvaluationCriteriaEntity, ProjectInitiationMessage, ProjectInitiationRequestEntity } from "../Meros.Portfolio";
import PortfolioHtmlEditor from "./PortfolioHtmlEditor";
import { useForceUpdate, useVersion } from "../../../Framework/Signum/React/Hooks";
import { DateTime } from 'luxon';
import { Finder } from "../../../Framework/Signum/React/Finder";
import { mlistItemContext } from "@framework/TypeContext";
import { SearchControl, SearchValue, SearchValueLine } from "../../../Framework/Signum/React/Search";
import { MeetingProtocolEntity, ProtocolPointEntity } from "../../Meros.Protocol/Meros.Protocol";
import { Tabs, Tab } from 'react-bootstrap';
import { FrameMessage } from "@framework/Signum.Entities";
import { StakeholderEntity, StakeholderMessage } from "../../Meros.Stakeholder/Meros.Stakeholder";
import { CellContext, StakeholderMap } from "../../Meros.Stakeholder/Templates/StakeholderMap";

export default function ProjectInitiationRequest(p: { ctx: TypeContext<ProjectInitiationRequestEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const [version, updateVersion] = useVersion();

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>
      <Tabs id="appTabs" defaultActiveKey={"main"} >
        <Tab eventKey="main" title={FrameMessage.Main.niceToString()} >
          {ctx.value.isNew || ctx.value.state == 'Draft' && <button className={'btn btn-sm btn-outline-secondary'} onClick={e => {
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
            <div className="col-sm-9">
              <div className="row">
                <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(a => a.version)} />
                </div>
                <div className="col-sm-3">
                  <AutoLine ctx={ctx.subCtx(a => a.projectManager)} />
                </div>
                {!ctx.value.isNew && ctx.value.state != 'Draft' && < div className="col-sm-3">
                  <SearchValueLine ctx={ctx} create findOptions={{
                    queryName: MeetingProtocolEntity,
                    filterOptions: [{ token: MeetingProtocolEntity.token(m => m.project), value: ctx.value }]
                  }} />
                  <SearchValueLine ctx={ctx} create findOptions={{
                    queryName: ProtocolPointEntity,
                    filterOptions: [
                      { token: ProtocolPointEntity.token(m => m.project), value: ctx.value },
                      { token: ProtocolPointEntity.token(m => m.meetingProtocol).hasValue(), operation: 'DistinctTo', value: true },
                    ]
                  }} />
                </div>}
              </div>

              <TextBoxLine ctx={ctx.subCtx(r => r.projectTitle)}
                valueHtmlAttributes={{ placeholder: ProjectInitiationMessage.ProjectTitlePlaceholder.niceToString() }} />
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
            {ctx.value.state != 'Draft' && <div className="col-sm-3">
              {

              }
            </div>}
          </div>
        </Tab>
        {!ctx.value.isNew && ctx.value.state != 'Draft' && <Tab eventKey="stakeholder" title={StakeholderEntity.nicePluralName()} >
          <div className='mt-3'>
            <SearchControl
              showTitle="h5"
              hideFullScreenButton
              create
              findOptions={{
                queryName: StakeholderEntity,
                filterOptions: [{ token: StakeholderEntity.token(a => a.project), value: ctx.value, frozen: true },]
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
        { token: StakeholderEntity.token(a => a.project), value: ctx.value },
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

function EvaluationCriteria(p: { ctx: TypeContext<ProjectInitiationRequestEntity> }) {
  const items = Finder.useFetchEntities({ queryName: PortfolioEvaluationCriteriaEntity }, []);

  const dicCriteria = mlistItemContext(p.ctx.subCtx(a => a.evaluationCriteriaValues)).toMap(a => a)
  const dicResult = mlistItemContext(p.ctx.subCtx(a => a.evaluationDimensionScores));
  return null;
  //return <ol>
  //  {items?.groupBy(i => i.dimension).map(d => <li key={d.key}>{d.key}
  //    <ul>
  //      {d.elements.groupBy(i => i.subCategory).map(s => <li key={s.key}>{s.key}


  //    </li>)
  //      }
  //    </ul>
  //  </li>)}
  //</ol>

}
