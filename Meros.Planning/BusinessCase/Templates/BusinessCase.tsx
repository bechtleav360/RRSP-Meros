import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip, EntityLine, DateTimeLine, ReadonlyBinding } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '../../../../Framework/Signum/React/Search';
import { BusinessCaseEntity, BusinessCaseMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';
import * as Services from '@framework/Services'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import Markdown from 'react-markdown';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { ProjectGoalEntity } from '../../PSC/Meros.Planning.PSC';
import { Entity, is, JavascriptMessage, Lite, MList, newMListElement, SearchMessage } from '@framework/Signum.Entities';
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
import PSCModal from '../../PSC/Templates/PSCModal';
import ProjectGoals from '../../PSC/Templates/ProjectGoals';
import { NavDropdown } from 'react-bootstrap';
import './BusinessCase.css'
import { downloadFile } from '../../../../Framework/Extensions/Signum.Files/Components/FileDownloader';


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
      <NavDropdown style={{ marginTop: -25, float: 'right' }} id="baseline" title={BusinessCaseMessage.ChangeHistory.niceToString()} >
        {ctx.value.baselines.length == 0 && <span className='px-1 text-muted'><small>{BusinessCaseMessage.NoBaselineCreated.niceToString()}</small></span>}
        <div style={{ maxHeight: 'calc(100vh - 100)', overflowY: 'auto' }}>
          {ctx.value.baselines.orderByDescending(bl => bl.element.version).map(bl => <NavDropdown.Item key={bl.rowId} title={bl.element.title ?? ''}
            onClick={e => {
              e.preventDefault();
              downloadFile(bl.element.baseLine).then(resp => Services.saveFile(resp));;
            }}>
            <div className='d-flex'>
              <FontAwesomeIcon icon='file-pdf' color='red' className='me-1' />
              <small>{`Version ${bl.element.version} ${bl.element.title ? bl.element.title.etc(20) : ''}`}</small>
            </div>
          </NavDropdown.Item>)}
        </div>
      </NavDropdown >
      <Tabs id="appTabs" defaultActiveKey="project" >
        <Tab eventKey="project" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.ProjectOverview.niceToString()} >
          <fieldset>
            <legend>{BusinessCaseMessage.ProjectOverview.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-3">
                <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly view={false} label={BusinessCaseMessage.ProjectName.niceToString()} />
              </div>
              <div className="col-sm-9">
                <GoalsGrid ctx={ctx.subCtx(bc => bc.projectGoals)} businessCase={ctx.value} />
              </div>
            </div>
            <MarkdownLine ctx={ctx.subCtx(b => b.projectSummary)} />
          </fieldset>
          <fieldset>
            <legend>{BusinessCaseMessage.ReasonsForTheProject.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.businessBackground)} />
              </div>
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.strategicOrientation)} />
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>{BusinessCaseMessage.BenefitsAndResults.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-4 d-flex">
                <AutoLine ctx={ctx.subCtx(bc => bc.benefitStartDate)} />
                <div style={{ minWidth:20, textAlign: 'center', alignContent: 'end' }} > - </div>
                <AutoLine ctx={ctx.subCtx(bc => bc.benefitEndDate)} />
              </div>
            </div>

            <div className="row mt-2">
              <div className="col-sm-4">
                <GoalsGrid ctx={ctx.subCtx(bc => bc.expectedBenefits)} businessCase={ctx.value} />
              </div>
              <div className="col-sm-4">
                <GoalsGrid ctx={ctx.subCtx(bc => bc.nonFinancialBenefits)} businessCase={ctx.value} />
              </div>
              <div className="col-sm-4">
                <GoalsGrid ctx={ctx.subCtx(bc => bc.measurableCriteria)} businessCase={ctx.value} />
              </div>
            </div>
          </fieldset>
        </Tab>

        <Tab eventKey="costs" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.CostsOptionsAndInvestment.niceToString()} >
          <fieldset>
            <legend>{BusinessCaseMessage.Costs.niceToString()}</legend>
            <div className="col-sm-2">
              <SearchValueLine ctx={ctx}
                label={BusinessCaseMessage.ExpectedTotalCosts.niceToString()}
                findOptions={{
                  queryName: OrderPositionEntity,
                  filterOptions: [{ token: OrderPositionEntity.token(op => op.order.entity!.projects).any(), value: ctx.value.project }],
                  groupResults: true
                }}
                valueToken={OrderPositionEntity.token(op => op.entity.totalPrice).sum()}
              />
            </div>
            <MarkdownLine ctx={ctx.subCtx(b => b.sourceOfFunding)} />
          </fieldset>

          <fieldset>
            <legend>{BusinessCaseMessage.OptionsAndAlternatives.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.possibleAlternatives)} />
              </div>
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.costBenefitComparison)} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{BusinessCaseMessage.InvestmentAssessment.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.returnOnInvestment)} />
              </div>
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.breakEvenAnalyse)} />
              </div>
            </div>
          </fieldset>
        </Tab>

        <Tab eventKey="risks" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.RiskAssessment.niceToString()} >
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
                { token: 'Entity.Id', displayName: '' },
              ],
              orderOptions: [{ token: ProjectRiskEntity.token(r => r.riskNumber), orderType: 'Ascending' }]
            }}
            formatters={removeLinkFormatter(ctx.subCtx(c => c.risks), forceUpdate)}
          />
        </Tab>

        <Tab eventKey="schedule" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.Schedules.niceToString()} >
          <fieldset>
            <legend>{BusinessCaseMessage.ScheduleAndMilestones.niceToString()}</legend>
            <div className="row">
              <label>{BusinessCaseMessage.ProjectTimeFrame.niceToString()}</label>
              <div className="col-sm-4 d-flex">
                <AutoLine ctx={new TypeContext(ctx.subCtx({ formGroupStyle: 'None' }), undefined, ProjectEntity.propertyRouteAssert(p => p.plannedStartDate), new ReadonlyBinding(projectInfo?.projectStart, ''))} />
                <div style={{ minWidth:20, textAlign: 'center', alignContent: 'end' }} > - </div>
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
                  { token: 'Entity.Id', displayName: '' },
                ],
                orderOptions: [{ token: MilestoneEntity.token(r => r.id), orderType: 'Ascending' }]
              }}
              formatters={removeLinkFormatter(ctx.subCtx(c => c.milestons), forceUpdate)}
            />
          </fieldset>

          <fieldset>
            <legend>{BusinessCaseEntity.nicePropertyName(bc => bc.reviewDates)}</legend>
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
                  { token: 'Entity.Id', displayName: '' },
                ],
                orderOptions: [{ token: EventEntity.token(r => r.date), orderType: 'Ascending' }]
              }}
              formatters={removeLinkFormatter(ctx.subCtx(c => c.reviewDates), forceUpdate)}
            />
          </fieldset>
        </Tab>

        <Tab eventKey="stakeholders" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.StakeholdersAndGovernance.niceToString()} >

          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.projectSponsors)} />
              <label className='my-1'>{BusinessCaseMessage.CommitteesAndSteeringCommittee.niceToString()}</label>
              <div style={{ padding: 5, minHeight: 40, border: "1px solid #dee2e6" }}>
                {projectInfo?.orgChart && <FileImage file={projectInfo.orgChart} placeholderSrc={ProjectEntity.nicePropertyName(prj => prj.projectOrganizationChart)} width="100%" />}
              </div>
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
                    { token: StakeholderEntity.token(r => r.name) },
                    { token: 'Entity.Id', displayName: '' },
                  ],
                  orderOptions: [{ token: StakeholderEntity.token(r => r.name), orderType: 'Ascending' }]
                }}
                formatters={removeLinkFormatter(ctx.subCtx(c => c.stakeholders), forceUpdate)}
              />
            </div>
          </div>
        </Tab>
      </Tabs>
    </div>
  );
}

function GoalsGrid(p: { ctx: TypeContext<MList<Lite<ProjectGoalEntity>>>, businessCase: BusinessCaseEntity }) {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  return (
    <div>
      <span>{ctx.niceName()}</span>
      <a className="ms-2" href="#"
        title={BusinessCaseMessage.Select0.niceToString(ctx.niceName())}
        onClick={async e => {
          e.preventDefault();
          var goals = await Finder.findMany<ProjectGoalEntity>({
            queryName: ProjectGoalEntity,
            filterOptions: [
              { token: ProjectGoalEntity.token(pg => pg.project), value: p.businessCase.project, frozen: true },
              { token: ProjectGoalEntity.token(pr => pr.entity), operation: 'IsNotIn', value: ctx.value.map(pg => pg.element), frozen: true },
            ]
          }, { searchControlProps: { create: false } });
          if (goals == null)
            return;

          goals.forEach(g => ctx.value.push(newMListElement(g)));
          p.businessCase.modified = true;

          forceUpdate();
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon icon="magnifying-glass" />
      </a>
      <a className="ms-2" href="#"
        title={SearchMessage.CreateNew0_G.niceToString(ProjectGoalEntity.niceName())}
        onClick={async e => {
          e.preventDefault();
          PSCModal.show(ProjectGoalEntity.nicePluralName(), ref => <ProjectGoals project={p.businessCase.project} innerRef={ref} />);
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon icon="external-link-square" />
      </a>
      <SearchControl
        showHeader={false}
        showFooter={false}
        allowSelection={false}
        findOptions={{
          queryName: ProjectGoalEntity,
          filterOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity), operation: 'IsIn', value: ctx.value.map(pg => pg.element), frozen: true }],
          columnOptionsMode: 'ReplaceAll',
          columnOptions: [
            { token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID") },
            { token: ProjectGoalEntity.token(pg => pg.title) },
            { token: 'Entity.Id', displayName: '' },
          ],
          orderOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
        }}
        formatters={removeLinkFormatter(ctx, forceUpdate)}
      />
    </div>
  );
}

function removeLinkFormatter(ctx : TypeContext<MList<Lite<Entity>>>, onRefresh: () => void) {
  return ({
    'Entity.Id': new Finder.CellFormatter((cell, cfc) => <a className='' href='#' onClick={e => {
      e.preventDefault();
      var item = ctx.value.single(i => is(cfc.row.entity, i.element));
      ctx.value.remove(item);
      ctx.findParentCtx(BusinessCaseEntity.typeName).value.modified = true;
      onRefresh();
    }} ><FontAwesomeIcon icon="x" fontSize="12" color="red" /></a>, false)
  });
}
