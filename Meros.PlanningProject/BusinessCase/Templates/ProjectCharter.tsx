import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, ReadonlyBinding } from '@framework/Lines'
import { SearchValueLine } from '../../../../Framework/Signum/React/Search';
import { CharterEntity, ProjectCharterMessage } from '../Meros.PlanningProject.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import * as Services from '@framework/Services'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { AssumptionEntity, ConstraintEntity, DeliverableEntity, GoalEntity, RequirementEntity, RequirementScope } from '../../PSC/Meros.PlanningProject.PSC';
import { getToString, JavascriptMessage, toLite } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { RiskEntity } from '../../../Meros.Risk/Meros.Risk';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { Tabs, Tab } from 'react-bootstrap';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol';
import { OrderPositionEntity } from '../../../Meros.Project/Orders/Meros.Project.Orders';
import { NavDropdown } from 'react-bootstrap';
import './BusinessCase.css'
import { downloadFile } from '../../../../Framework/Extensions/Signum.Files/Components/FileDownloader';
import { PlanningRoleEntity } from '../../Base/Meros.PlanningProject.Base';
import { PSCGrid, ProjectPartGrid } from './ProjectPartGrid'
import { ProjectCharterTextBlockLine } from './ProjectCharterTextBlock';
import { EventEntity } from '../../WorkPackage/Meros.PlanningProject.WorkPackage';

export default function ProjectCharter(p: { ctx: TypeContext<CharterEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const projectInfo = Finder.useInDBMany(ctx.value.domain, {
    projectStart: ProjectEntity.token(p => p.entity.plannedStartDate),
    projectEnd: ProjectEntity.token(p => p.entity.plannedEndDate),
    orgChart: ProjectEntity.token(p => p.entity.organizationChart),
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
              <FontAwesomeIcon aria-hidden={true} icon='file-lines' color='red' className='me-1' />
              <small>{`Version ${bl.element.version} ${bl.element.title ? bl.element.title.etc(20) : ''}`}</small>
            </div>
          </NavDropdown.Item>)}
        </div>
      </NavDropdown >
      <Tabs id="appTabs" defaultActiveKey="project" >
        <Tab eventKey="project" className="bc-tab-vertical-scroll" title={ProjectCharterMessage.Overview.niceToString()} >
          <fieldset>
            <legend>{ProjectCharterMessage.Overview.niceToString()}</legend>
            <div className="row">
              <div className="col-sm-3">
                <EntityLine ctx={ctx.subCtx(b => b.domain)} readOnly view={false} label={ProjectCharterMessage.Name.niceToString()} />
              </div>
              <div className="col-sm-9">
                <MarkdownLine ctx={ctx.subCtx(b => b.projectSummary)} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{ProjectCharterMessage.Scope.niceToString()}</legend>
            <MarkdownLine ctx={ctx.subCtx(b => b.scopeSummary)} />
            <div className="row mt-2">
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.inScopeRequirements)} type={RequirementEntity} parentEntity={ctx.value}
                  extraFilter={{ token: RequirementEntity.token(pg => pg.entity.inOut), value: RequirementScope.value('IN'), frozen: true }} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.outOfScopeRequirements)} type={RequirementEntity} parentEntity={ctx.value}
                  extraFilter={{ token: RequirementEntity.token(pg => pg.entity.inOut), value: RequirementScope.value('OUT'), frozen: true }} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{CharterEntity.nicePropertyName(pc => pc.successCriteria)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.successCriteria)} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.successCriteriaGoals)} type={GoalEntity} parentEntity={ctx.value} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{CharterEntity.nicePropertyName(pc => pc.stakeholders)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.stakeholders)} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.stakeholderGoals)} type={GoalEntity} parentEntity={ctx.value}
                  extraColumn={{ token: GoalEntity.token(pg => pg.entity.acceptedBy) }} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{CharterEntity.nicePropertyName(pc => pc.deliverables)}</legend>
            <PSCGrid ctx={ctx.subCtx(bc => bc.deliverables)} type={DeliverableEntity} parentEntity={ctx.value} />
            <div className="row">
              <div className="col-sm-6">
              </div>
              <div className="col-sm-6">
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{CharterEntity.nicePropertyName(pc => pc.requirements)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.requirement)} />
              </div>
              <div className="col-sm-6">
                <PSCGrid ctx={ctx.subCtx(bc => bc.requirements)} type={RequirementEntity} parentEntity={ctx.value} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{CharterEntity.nicePropertyName(pc => pc.constraints)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.constraint)} />
              </div>
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.constraints)} type={ConstraintEntity} parentEntity={ctx.value} tokenEntity={ConstraintEntity.token(a => a.domain)} columns={[
                  { token: ConstraintEntity.token(pc => pc.title) },
                  { token: ConstraintEntity.token(pc => pc.entity.description) },
                ]} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{CharterEntity.nicePropertyName(pc => pc.assumptions)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <MarkdownLine ctx={ctx.subCtx(b => b.assumption)} />
              </div>
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.assumptions)} type={AssumptionEntity} parentEntity={ctx.value} tokenEntity={AssumptionEntity.token(a => a.domain)} columns={[
                  { token: AssumptionEntity.token(pc => pc.title) },
                  { token: AssumptionEntity.token(pc => pc.entity.description) },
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
              <ProjectPartGrid ctx={ctx.subCtx(bc => bc.risks)} type={RiskEntity} parentEntity={ctx.value} tokenEntity={RiskEntity.token(a => a.domain)} columns={[
                { token: RiskEntity.token(r => r.riskNumber) },
                { token: RiskEntity.token(r => r.type) },
                { token: RiskEntity.token(r => r.title) },
                { token: RiskEntity.token(r => r.probability) },
                { token: RiskEntity.token(r => r.impact) },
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
                  filterOptions: [{ token: OrderPositionEntity.token(op => op.order.entity!.domains).any(), value: ctx.value.domain }],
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
                  <label>{ProjectCharterMessage.TimeFrame.niceToString()}</label>
                  <div className="col-sm-4 d-flex">
                    <AutoLine ctx={new TypeContext(ctx.subCtx({ formGroupStyle: 'None' }), undefined, ProjectEntity.propertyRouteAssert(p => p.plannedStartDate), new ReadonlyBinding(projectInfo?.projectStart, ''))} />
                    <div style={{ minWidth: 20, textAlign: 'center', alignContent: 'end' }} > - </div>
                    <AutoLine ctx={new TypeContext(ctx.subCtx({ formGroupStyle: 'None' }), undefined, ProjectEntity.propertyRouteAssert(p => p.plannedEndDate), new ReadonlyBinding(projectInfo?.projectEnd, ''))} />
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.milestones)} type={MilestoneEntity} parentEntity={ctx.value} tokenEntity={MilestoneEntity.token(a => a.domain)} columns={[
                  { token: MilestoneEntity.token(r => r.name) },
                  { token: MilestoneEntity.token(r => r.entity.description) },
                ]} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>{CharterEntity.nicePropertyName(pc => pc.reviewDates)}</legend>
            <div className="row">
              <div className="col-sm-6">
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.reviewDates)} type={EventEntity} parentEntity={ctx.value} tokenEntity={EventEntity.token(a => a.project)} columns={[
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
                <ProjectPartGrid ctx={ctx.subCtx(bc => bc.roles)} type={PlanningRoleEntity} parentEntity={ctx.value} tokenEntity={PlanningRoleEntity.token(a => a.project)} columns={[
                  { token: PlanningRoleEntity.token(r => r.name) },
                  { token: PlanningRoleEntity.token(r => r.entity.users).separatedByNewLine().append(u => u.user) },
                ]} />
              </div>
            </div>
          </fieldset>
        </Tab>

        <Tab eventKey="procedure" className="bc-tab-vertical-scroll" title={ProjectCharterMessage.Procedure.niceToString()} >
          {ctx.value.isNew || <div className="row">
            <div className="col-sm-2">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.method)} charter={toLite(ctx.value)} propertyRoute={CharterEntity.tryPropertyRoute(pc => pc.method)!}
                name={getToString(ctx.value.domain)} />
            </div>
            <div className="col-sm-2">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.roleDescription)} charter={toLite(ctx.value)} propertyRoute={CharterEntity.tryPropertyRoute(pc => pc.roleDescription)!}
                name={getToString(ctx.value.domain)} />
            </div>
            <div className="col-sm-2">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.summary)} charter={toLite(ctx.value)} propertyRoute={CharterEntity.tryPropertyRoute(pc => pc.summary)!}
                name={getToString(ctx.value.domain)} />
            </div>
            <div className="col-sm-2">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.changeManagement)} charter={toLite(ctx.value)} propertyRoute={CharterEntity.tryPropertyRoute(pc => pc.changeManagement)!}
                name={getToString(ctx.value.domain)} />
            </div>
            <div className="col-sm-2">
              <ProjectCharterTextBlockLine ctx={ctx.subCtx(s => s.configurationManagement)} charter={toLite(ctx.value)} propertyRoute={CharterEntity.tryPropertyRoute(pc => pc.configurationManagement)!}
                name={getToString(ctx.value.domain)} />
            </div>
          </div>}
          <MarkdownLine ctx={ctx.subCtx(b => b.businessImplementation)} />
        </Tab>
      </Tabs>
    </div>
  );
}
