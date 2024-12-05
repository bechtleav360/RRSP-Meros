import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, ReadonlyBinding } from '@framework/Lines'
import { ColumnOption, FilterOption, SearchControl, SearchValueLine } from '../../../../Framework/Signum/React/Search';
import { ProjectCharterEntity, ProjectCharterMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import * as Services from '@framework/Services'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { IProjectScope, ProjectAssumptionEntity, ProjectConstraintEntity, ProjectDeliverableEntity, ProjectGoalEntity, ProjectRequirementEntity, RequirementScope } from '../../PSC/Meros.Planning.PSC';
import { Entity, getToString, is, JavascriptMessage, Lite, MList, newMListElement, SearchMessage, toLite } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { Tabs, Tab } from 'react-bootstrap';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol';
import { FileImage } from '../../../../Framework/Extensions/Signum.Files/Components/FileImage';
import { StakeholderEntity } from '../../../Meros.Stakeholder/Meros.Stakeholder';
import { EventEntity } from '../../../Meros.Roadmap/Meros.Roadmap';
import { OrderPositionEntity } from '../../../Meros.Project/Orders/Meros.Project.Orders';
import PSCModal from '../../PSC/Templates/PSCModal';
import ProjectGoals from '../../PSC/Templates/ProjectGoals';
import { NavDropdown } from 'react-bootstrap';
import './BusinessCase.css'
import { downloadFile } from '../../../../Framework/Extensions/Signum.Files/Components/FileDownloader';
import { HtmlViewer } from '../../../../Framework/Extensions/Signum.Dashboard/Admin/TextPart';
import ProjectRequirements from '../../PSC/Templates/ProjectRequirements';
import { getQueryKey, Type } from '@framework/Reflection';
import ProjectDeliverable from '../../PSC/Templates/ProjectDeliverable';
import ProjectDeliverables from '../../PSC/Templates/ProjectDeliverables';
import ProjectConstraints from '../../PSC/Templates/ProjectConstraints';
import ProjectAssumptions from '../../PSC/Templates/ProjectAssumptions';
import { PlanningRoleEntity } from '../../Base/Meros.Planning.Base';
import { Constructor } from '../../../../Framework/Signum/React/Constructor';
import { PSCGrid, ProjectPartGrid } from './ProjectPartGrid'
import { ProjectCharterTextBlockLine } from './ProjectCharterTextBlock';

export default function ProjectCharter(p: { ctx: TypeContext<ProjectCharterEntity> }): React.JSX.Element | string {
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
      <NavDropdown style={{ marginTop: -25, float: 'right' }} id="baseline" title={ProjectCharterMessage.ChangeHistory.niceToString()} >
        {ctx.value.baselines.length == 0 && <span className='px-1 text-muted'><small>{ProjectCharterMessage.NoBaselineCreated.niceToString()}</small></span>}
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
        <Tab eventKey="project" className="bc-tab-vertical-scroll" title={ProjectCharterMessage.ProjectOverview.niceToString()} >
          <fieldset>
            <legend>{ProjectCharterMessage.ProjectOverview.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-3">
                <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly view={false} label={ProjectCharterMessage.ProjectName.niceToString()} />
              </div>
              <div className="col-sm-9">
                <MarkdownLine ctx={ctx.subCtx(b => b.projectSummary)} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterMessage.ProjectScope.niceToString()}</legend>
            <MarkdownLine ctx={ctx.subCtx(b => b.scopeSummary)} />
            <div className="row mt-2">
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.inScopeRequirements)} type={ProjectRequirementEntity} parentEntity={ctx.value}
                  extraFilter={{ token: ProjectRequirementEntity.token(pg => pg.entity.inOut), value: RequirementScope.value('IN'), frozen: true }} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.outOfScopeRequirements)} type={ProjectRequirementEntity} parentEntity={ctx.value}
                  extraFilter={{ token: ProjectRequirementEntity.token(pg => pg.entity.inOut), value: RequirementScope.value('OUT'), frozen: true }} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterEntity.nicePropertyName(pc => pc.successCriteria)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.successCriteria)} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.successCriteriaGoals)} type={ProjectGoalEntity} parentEntity={ctx.value} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterEntity.nicePropertyName(pc => pc.stakeholders)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.stakeholders)} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.stakeholderGoals)} type={ProjectGoalEntity} parentEntity={ctx.value}
                  extraColumn={{ token: ProjectGoalEntity.token(pg => pg.entity.acceptedBy) }} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterEntity.nicePropertyName(pc => pc.deliverables)}</legend>
            <PSCGrid ctx={ctx.subCtx(bc => bc.deliverables)} type={ProjectDeliverableEntity} parentEntity={ctx.value} />
            <div className="row">
              <div className="col-sm-6">
              </div>
              <div className="col-sm-6">
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterEntity.nicePropertyName(pc => pc.requirements)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.requirement)} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.requirements)} type={ProjectRequirementEntity} parentEntity={ctx.value} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterEntity.nicePropertyName(pc => pc.constraints)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.constraint)} />
              </div>
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.constraints)} type={ProjectConstraintEntity} parentEntity={ctx.value} columns={[
                  { token: ProjectConstraintEntity.token(pc => pc.title) },
                  { token: ProjectConstraintEntity.token(pc => pc.entity.description) },
                ]} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterEntity.nicePropertyName(pc => pc.assumptions)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.assumption)} />
              </div>
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.assumptions)} type={ProjectAssumptionEntity} parentEntity={ctx.value} columns={[
                  { token: ProjectAssumptionEntity.token(pc => pc.title) },
                  { token: ProjectAssumptionEntity.token(pc => pc.entity.description) },
                ]} />
              </div>
            </div>
          </fieldset>
        </Tab>

        <Tab eventKey="risks" className="bc-tab-vertical-scroll" title={ProjectCharterMessage.RiskAssessment.niceToString()} >

          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.risk)} />
            </div>
            <div className="col-sm-6">
              <ProjectPartGrid ctx={ctx.subCtx(bc => bc.risks)} type={ProjectRiskEntity} parentEntity={ctx.value} columns={[
                { token: ProjectRiskEntity.token(r => r.riskNumber) },
                { token: ProjectRiskEntity.token(r => r.type) },
                { token: ProjectRiskEntity.token(r => r.title) },
                { token: ProjectRiskEntity.token(r => r.probability) },
                { token: ProjectRiskEntity.token(r => r.impact) },
              ]} />
            </div>
          </div>

        </Tab>

        <Tab eventKey="schedule" className="bc-tab-vertical-scroll" title={ProjectCharterMessage.CostsTimeAndResources.niceToString()} >
          <fieldset>
            <legend>{ProjectCharterMessage.Costs.niceToString()}</legend>
            <div className="col-sm-2">
              <SearchValueLine ctx={ctx}
                label={ProjectCharterMessage.ExpectedTotalCosts.niceToString()}
                findOptions={{
                  queryName: OrderPositionEntity,
                  filterOptions: [{ token: OrderPositionEntity.token(op => op.order.entity!.projects).any(), value: ctx.value.project }],
                  groupResults: true
                }}
                valueToken={OrderPositionEntity.token(op => op.entity.totalPrice).sum()}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterMessage.ScheduleAndMilestones.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-6">
                <div className="row">
                  <label>{ProjectCharterMessage.ProjectTimeFrame.niceToString()}</label>
                  <div className="col-sm-4 d-flex">
                    <AutoLine ctx={new TypeContext(ctx.subCtx({ formGroupStyle: 'None' }), undefined, ProjectEntity.propertyRouteAssert(p => p.plannedStartDate), new ReadonlyBinding(projectInfo?.projectStart, ''))} />
                    <div style={{ minWidth: 20, textAlign: 'center', alignContent: 'end' }} > - </div>
                    <AutoLine ctx={new TypeContext(ctx.subCtx({ formGroupStyle: 'None' }), undefined, ProjectEntity.propertyRouteAssert(p => p.plannedEndDate), new ReadonlyBinding(projectInfo?.projectEnd, ''))} />
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.milestons)} type={MilestoneEntity} parentEntity={ctx.value} columns={[
                  { token: MilestoneEntity.token(r => r.name) },
                  { token: MilestoneEntity.token(r => r.entity.description) },
                ]} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterEntity.nicePropertyName(pc => pc.reviewDates)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.reviewDates)} type={EventEntity} parentEntity={ctx.value} columns={[
                  { token: EventEntity.token(r => r.date) },
                  { token: EventEntity.token(r => r.name) },
                ]} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterMessage.Resources.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.resources)} />
              </div>
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.roles)} type={PlanningRoleEntity} parentEntity={ctx.value} columns={[
                  { token: PlanningRoleEntity.token(r => r.name) },
                  { token: PlanningRoleEntity.token(r => r.entity.users).separatedByNewLine().append(u => u.user) },
                ]} />
              </div>
            </div>
          </fieldset>
        </Tab>

        {ctx.value.isNew || <Tab eventKey="procedure" className="bc-tab-vertical-scroll" title={ProjectCharterMessage.ProjectProcedure.niceToString()} >
          <div className="row">
            <div className="col-sm-4">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.method)} owner={toLite(ctx.value)} propertyRoute={ProjectCharterEntity.tryPropertyRoute(pc => pc.method)!}
                name={getToString(ctx.value.project)} />
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.roleDescription)} owner={toLite(ctx.value)} propertyRoute={ProjectCharterEntity.tryPropertyRoute(pc => pc.roleDescription)!}
                name={getToString(ctx.value.project)} />
            </div>
            <div className="col-sm-4">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.summary)} owner={toLite(ctx.value)} propertyRoute={ProjectCharterEntity.tryPropertyRoute(pc => pc.summary)!}
                name={getToString(ctx.value.project)} />
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.businessImplementation)} owner={toLite(ctx.value)} propertyRoute={ProjectCharterEntity.tryPropertyRoute(pc => pc.businessImplementation)!}
                name={getToString(ctx.value.project)} />
            </div>
            <div className="col-sm-4">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.changeManagement)} owner={toLite(ctx.value)} propertyRoute={ProjectCharterEntity.tryPropertyRoute(pc => pc.changeManagement)!}
                name={getToString(ctx.value.project)} />
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.configurationManagement)} owner={toLite(ctx.value)} propertyRoute={ProjectCharterEntity.tryPropertyRoute(pc => pc.configurationManagement)!}
                name={getToString(ctx.value.project)} />
            </div>
          </div>
        </Tab>}
      </Tabs>
    </div>
  );
}
