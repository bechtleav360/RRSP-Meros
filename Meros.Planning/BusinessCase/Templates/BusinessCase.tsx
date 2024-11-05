import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip, EntityLine, DateTimeLine, ReadonlyBinding } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '../../../../Framework/Signum/React/Search';
import { BusinessCaseEntity, BusinessCaseMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import Markdown from 'react-markdown';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { ProjectGoalEntity } from '../../PSC/Meros.Planning.PSC';
import { JavascriptMessage, Lite, newMListElement } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { Tabs, Tab } from 'react-bootstrap';
import { DateTime } from 'luxon';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol';
import { FileImage } from '../../../../Framework/Extensions/Signum.Files/Components/FileImage';
import { StakeholderEntity } from '../../../Meros.Stakeholder/Meros.Stakeholder';
import { EventEntity } from '../../../Meros.Roadmap/Meros.Roadmap';
import { FileDownloader } from '../../../../Framework/Extensions/Signum.Files/Files';
import { OrderPositionEntity } from '../../../Meros.Project/Orders/Meros.Project.Orders';


export default function BusinessCase(p: { ctx: TypeContext<BusinessCaseEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const projectInfo = Finder.useInDBMany(ctx.value.project, {
    projectStart: ProjectEntity.token(p => p.entity.plannedStartDate),
    projectEnd: ProjectEntity.token(p => p.entity.plannedEndDate),
    orgChart: ProjectEntity.token(p => p.entity.projectOrganizationChart),
  });

  if (projectInfo === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <Tabs id="appTabs" defaultActiveKey="project" >
        <Tab eventKey="project" title={BusinessCaseMessage.ProjectOverview.niceToString()} >
          <div className="row">
            <div className="col-sm-3">
              <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly view={false} />
            </div>
            <div className="col-sm-9">
              <span>{BusinessCaseEntity.nicePropertyName(bs => bs.projectGoals)}</span>
              <a className="ms-2" href="#"
                title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.projectGoals))}
                onClick={async e => {
                  e.preventDefault();
                  var goals = await Finder.findMany<ProjectGoalEntity>({
                    queryName: ProjectGoalEntity,
                    filterOptions: [
                      { token: ProjectGoalEntity.token(pg => pg.project), value: ctx.value.project, frozen: true },
                      { token: ProjectGoalEntity.token(pr => pr.entity), operation: 'IsNotIn', value: ctx.value.projectGoals.map(pg => pg.element), frozen: true },
                    ]
                  });
                  if (goals == null)
                    return;

                  goals.forEach(g => ctx.value.projectGoals.push(newMListElement(g)));
                  ctx.value.modified = true;

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
              <SearchControl
                showHeader={false}
                showFooter={false}
                allowSelection={false}
                findOptions={{
                  queryName: ProjectGoalEntity,
                  filterOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity), operation: 'IsIn', value: ctx.value.projectGoals.map(pg => pg.element), frozen: true }],
                  columnOptionsMode: 'ReplaceAll',
                  columnOptions: [
                    { token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID") },
                    { token: ProjectGoalEntity.token(pg => pg.title) },
                    //{ token: ProjectGoalEntity.token(pg => pg.entity.description) },
                  ],
                  orderOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
                }}
              />
            </div>
          </div>
          <MarkdownLine ctx={ctx.subCtx(b => b.projectSummary)} />


          <fieldset>
            <legend>{BusinessCaseMessage.ChangeHistory.niceToString()}</legend>
            <div className='d-flex me-2' style={{ overflowX: 'auto' }}>
              {ctx.value.baseLines.map(bl => <div key={bl.element.version} className='me-5 text-center'>
                <small>Version {bl.element.version}</small>
                <div style={{ minHeight: 30 }}><small>{bl.element.title}</small></div>

                <div className='d-flex align-items-center justify-content-center'>
                  <FontAwesomeIcon icon='file-pdf' size='3x' color='red' />
                  <FileDownloader showFileIcon={false} entityOrLite={bl.element.baseLine} hideFileName />
                </div>
              </div>)}
            </div>
          </fieldset>
        </Tab>
        <Tab eventKey="reasons" title={BusinessCaseMessage.ReasonsForTheProject.niceToString()} >
          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.businessBackground)} />
            </div>
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.strategicOrientation)} />
            </div>
          </div>
        </Tab>
        <Tab eventKey="benefits" title={BusinessCaseMessage.BenefitsAndResults.niceToString()} >
          <div className="row">
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(bc => bc.benefitStartDate)} />
            </div>
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(bc => bc.benefitEndDate)} />
            </div>
          </div>

          <div className="row mt-2">
            <div className="col-sm-4">
              <span>{BusinessCaseEntity.nicePropertyName(bs => bs.expectedBenefits)}</span>
              <a className="ms-2" href="#"
                title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.expectedBenefits))}
                onClick={async e => {
                  e.preventDefault();
                  var goals = await Finder.findMany<ProjectGoalEntity>({
                    queryName: ProjectGoalEntity,
                    filterOptions: [
                      { token: ProjectGoalEntity.token(pg => pg.project), value: ctx.value.project, frozen: true },
                      { token: ProjectGoalEntity.token(pr => pr.entity), operation: 'IsNotIn', value: ctx.value.expectedBenefits.map(pg => pg.element), frozen: true },
                    ]
                  });
                  if (goals == null)
                    return;

                  goals.forEach(g => ctx.value.expectedBenefits.push(newMListElement(g)));
                  ctx.value.modified = true;

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
              <SearchControl
                showHeader={false}
                showFooter={false}
                allowSelection={false}
                findOptions={{
                  queryName: ProjectGoalEntity,
                  filterOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity), operation: 'IsIn', value: ctx.value.expectedBenefits.map(pg => pg.element), frozen: true }],
                  columnOptionsMode: 'ReplaceAll',
                  columnOptions: [
                    { token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID") },
                    { token: ProjectGoalEntity.token(pg => pg.title) },
                  ],
                  orderOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
                }}
              />
            </div>
            <div className="col-sm-4">
              <span>{BusinessCaseEntity.nicePropertyName(bs => bs.nonFinancialBenefits)}</span>
              <a className="ms-2" href="#"
                title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.nonFinancialBenefits))}
                onClick={async e => {
                  e.preventDefault();
                  var goals = await Finder.findMany<ProjectGoalEntity>({
                    queryName: ProjectGoalEntity,
                    filterOptions: [
                      { token: ProjectGoalEntity.token(pg => pg.project), value: ctx.value.project, frozen: true },
                      { token: ProjectGoalEntity.token(pr => pr.entity), operation: 'IsNotIn', value: ctx.value.nonFinancialBenefits.map(pg => pg.element), frozen: true },
                    ]
                  });
                  if (goals == null)
                    return;

                  goals.forEach(g => ctx.value.nonFinancialBenefits.push(newMListElement(g)));
                  ctx.value.modified = true;

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
              <SearchControl
                showHeader={false}
                showFooter={false}
                allowSelection={false}
                findOptions={{
                  queryName: ProjectGoalEntity,
                  filterOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity), operation: 'IsIn', value: ctx.value.nonFinancialBenefits.map(pg => pg.element), frozen: true }],
                  columnOptionsMode: 'ReplaceAll',
                  columnOptions: [
                    { token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID") },
                    { token: ProjectGoalEntity.token(pg => pg.title) },
                  ],
                  orderOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
                }}
              />
            </div>
            <div className="col-sm-4">
              <span>{BusinessCaseEntity.nicePropertyName(bs => bs.measurableCriteria)}</span>
              <a className="ms-2" href="#"
                title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.measurableCriteria))}
                onClick={async e => {
                  e.preventDefault();
                  var goals = await Finder.findMany<ProjectGoalEntity>({
                    queryName: ProjectGoalEntity,
                    filterOptions: [
                      { token: ProjectGoalEntity.token(pg => pg.project), value: ctx.value.project, frozen: true },
                      { token: ProjectGoalEntity.token(pr => pr.entity), operation: 'IsNotIn', value: ctx.value.measurableCriteria.map(pg => pg.element), frozen: true },
                    ]
                  });
                  if (goals == null)
                    return;

                  goals.forEach(g => ctx.value.measurableCriteria.push(newMListElement(g)));
                  ctx.value.modified = true;

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
              <SearchControl
                showHeader={false}
                showFooter={false}
                allowSelection={false}
                findOptions={{
                  queryName: ProjectGoalEntity,
                  filterOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity), operation: 'IsIn', value: ctx.value.measurableCriteria.map(pg => pg.element), frozen: true }],
                  columnOptionsMode: 'ReplaceAll',
                  columnOptions: [
                    { token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID") },
                    { token: ProjectGoalEntity.token(pg => pg.title) },
                  ],
                  orderOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
                }}
              />
            </div>
          </div>
        </Tab>
        <Tab eventKey="costs" title={BusinessCaseMessage.Costs.niceToString()} >

          <div className="col-sm-2">
            <SearchValueLine ctx={ctx}
              label={BusinessCaseMessage.ExpectedTotalCosts.niceToString()}
              findOptions={{
                queryName: OrderPositionEntity,
                filterOptions: [{ token: OrderPositionEntity.token(op => op.entity.projects).any(), value: ctx.value.project }],
                groupResults: true
              }}
              valueToken={OrderPositionEntity.token(op => op.entity.totalPrice).sum()}
            />
          </div>

          <MarkdownLine ctx={ctx.subCtx(b => b.sourceOfFunding)} />
        </Tab>
        <Tab eventKey="risks" title={BusinessCaseMessage.RiskAssessment.niceToString()} >
          <span>{BusinessCaseMessage.RiskAssessment.niceToString()}</span>
          <a className="ms-2" href="#"
            title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.risks))}
            onClick={async e => {
              e.preventDefault();
              var risks = await Finder.findMany<ProjectRiskEntity>({
                queryName: ProjectRiskEntity,
                filterOptions: [
                  { token: ProjectRiskEntity.token(pg => pg.project), value: ctx.value.project, frozen: true },
                  { token: ProjectRiskEntity.token(pr => pr.entity), operation: 'IsNotIn', value: ctx.value.risks.map(pg => pg.element), frozen: true },
                ]
              });
              if (risks == null)
                return;

              risks.forEach(r => ctx.value.risks.push(newMListElement(r)));
              ctx.value.modified = true;

              forceUpdate();
            }}
            style={{ color: "gray" }}>
            <FontAwesomeIcon icon="magnifying-glass" />
          </a>
          <SearchControl
            showHeader={false}
            showFooter={false}
            allowSelection={false}
            findOptions={{
              queryName: ProjectRiskEntity,
              filterOptions: [{ token: ProjectRiskEntity.token(r => r.entity), operation: 'IsIn', value: ctx.value.risks.map(r => r.element), frozen: true }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions: [
                { token: ProjectRiskEntity.token(r => r.riskNumber) },
                { token: ProjectRiskEntity.token(r => r.type) },
                { token: ProjectRiskEntity.token(r => r.title) },
                { token: ProjectRiskEntity.token(r => r.probability) },
                { token: ProjectRiskEntity.token(r => r.impact) },
              ],
              orderOptions: [{ token: ProjectRiskEntity.token(r => r.riskNumber), orderType: 'Ascending' }]
            }}
          />
        </Tab>
        <Tab eventKey="schedule" title={BusinessCaseMessage.ScheduleAndMilestones.niceToString()} >

          <div className="row">
            <label>{BusinessCaseMessage.ProjectTimeFrame.niceToString()}</label>
            <div className="col-sm-2">
              <AutoLine ctx={new TypeContext(ctx.subCtx({ formGroupStyle: 'None' }), undefined, ProjectEntity.propertyRouteAssert(p => p.plannedStartDate), new ReadonlyBinding(projectInfo?.projectStart, ''))} />
            </div>
            <div className="col-sm-2">
              <AutoLine ctx={new TypeContext(ctx.subCtx({ formGroupStyle: 'None' }), undefined, ProjectEntity.propertyRouteAssert(p => p.plannedEndDate), new ReadonlyBinding(projectInfo?.projectEnd, ''))} />
            </div>
          </div>
          <div className='mt-2'>{MilestoneEntity.nicePluralName()}
            <a className="ms-2" href="#"
              title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.milestons))}
              onClick={async e => {
                e.preventDefault();
                var milestones = await Finder.findMany<MilestoneEntity>({
                  queryName: MilestoneEntity,
                  filterOptions: [
                    { token: MilestoneEntity.token(m => m.project), value: ctx.value.project, frozen: true },
                    { token: MilestoneEntity.token(m => m.entity), operation: 'IsNotIn', value: ctx.value.milestons.map(m => m.element), frozen: true },
                  ]
                });
                if (milestones == null)
                  return;

                milestones.forEach(r => ctx.value.milestons.push(newMListElement(r)));
                ctx.value.modified = true;

                forceUpdate();
              }}
              style={{ color: "gray" }}>
              <FontAwesomeIcon icon="magnifying-glass" />
            </a>
          </div>
          <SearchControl
            showHeader={false}
            showFooter={false}
            allowSelection={false}
            findOptions={{
              queryName: MilestoneEntity,
              filterOptions: [{ token: MilestoneEntity.token(r => r.entity), operation: 'IsIn', value: ctx.value.milestons.map(r => r.element), frozen: true }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions: [
                { token: MilestoneEntity.token(r => r.name) },
              ],
              orderOptions: [{ token: MilestoneEntity.token(r => r.id), orderType: 'Ascending' }]
            }}
          />
        </Tab>
        <Tab eventKey="stakeholders" title={BusinessCaseMessage.StakeholdersAndGovernance.niceToString()} >

          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.projectSponsors)} />
              <label className='my-1'>{BusinessCaseMessage.CommitteesAndSteeringCommittee.niceToString()}</label>
              {projectInfo?.orgChart && <FileImage file={projectInfo.orgChart} placeholderSrc={ProjectEntity.nicePropertyName(prj => prj.projectOrganizationChart)} width="100%" />}
            </div>
            <div className="col-sm-6">
              <span>{BusinessCaseEntity.nicePropertyName(bc => bc.stakeholders)}</span>
              <a className="ms-2" href="#"
                title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.stakeholders))}
                onClick={async e => {
                  e.preventDefault();
                  var stakeholders = await Finder.findMany<StakeholderEntity>({
                    queryName: StakeholderEntity,
                    filterOptions: [
                      { token: StakeholderEntity.token(m => m.project), value: ctx.value.project, frozen: true },
                      { token: StakeholderEntity.token(m => m.entity), operation: 'IsNotIn', value: ctx.value.stakeholders.map(m => m.element), frozen: true },
                    ]
                  });
                  if (stakeholders == null)
                    return;

                  stakeholders.forEach(r => ctx.value.stakeholders.push(newMListElement(r)));
                  ctx.value.modified = true;

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </a>
              <SearchControl
                showHeader={false}
                showFooter={false}
                allowSelection={false}
                findOptions={{
                  queryName: StakeholderEntity,
                  filterOptions: [{ token: StakeholderEntity.token(r => r.entity), operation: 'IsIn', value: ctx.value.stakeholders.map(r => r.element), frozen: true }],
                  columnOptionsMode: 'ReplaceAll',
                  columnOptions: [
                    { token: StakeholderEntity.token(r => r.name), },
                  ],
                  orderOptions: [{ token: StakeholderEntity.token(r => r.name), orderType: 'Ascending' }]
                }}
              />
            </div>
          </div>
        </Tab>
        <Tab eventKey="options" title={BusinessCaseMessage.OptionsAndAlternatives.niceToString()} >
          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.possibleAlternatives)} />
            </div>
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.costBenefitComparison)} />
            </div>
          </div>
        </Tab>
        <Tab eventKey="review" title={BusinessCaseEntity.nicePropertyName(bc => bc.reviewDates)} >
          <span>{BusinessCaseEntity.nicePropertyName(bc => bc.reviewDates)}</span>
          <a className="ms-2" href="#"
            title={BusinessCaseMessage.Select0.niceToString(BusinessCaseEntity.nicePropertyName(bc => bc.reviewDates))}
            onClick={async e => {
              e.preventDefault();
              var events = await Finder.findMany<EventEntity>({
                queryName: EventEntity,
                filterOptions: [
                  { token: EventEntity.token(m => m.project), value: ctx.value.project, frozen: true },
                  { token: EventEntity.token(m => m.entity), operation: 'IsNotIn', value: ctx.value.reviewDates.map(m => m.element), frozen: true },
                ]
              });
              if (events == null)
                return;

              events.forEach(r => ctx.value.reviewDates.push(newMListElement(r)));
              ctx.value.modified = true;

              forceUpdate();
            }}
            style={{ color: "gray" }}>
            <FontAwesomeIcon icon="magnifying-glass" />
          </a>
          <SearchControl
            showHeader={false}
            showFooter={false}
            allowSelection={false}
            findOptions={{
              queryName: EventEntity,
              filterOptions: [{ token: EventEntity.token(r => r.entity), operation: 'IsIn', value: ctx.value.reviewDates.map(r => r.element), frozen: true }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions: [
                { token: EventEntity.token(r => r.date) },
                { token: EventEntity.token(r => r.name) },
              ],
              orderOptions: [{ token: EventEntity.token(r => r.date), orderType: 'Ascending' }]
            }}
          />
        </Tab>
        <Tab eventKey="investment" title={BusinessCaseMessage.InvestmentAssessment.niceToString()} >
          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.returnOnInvestment)} />
            </div>
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.breakEvenAnalyse)} />
            </div>
          </div>
        </Tab>
      </Tabs>
    </div>
  );
}

