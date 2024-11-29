import * as React from 'react'
import { TypeContext, EntityLine } from '@framework/Lines'
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { BusinessCaseEntity, BusinessCaseMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import * as Services from '@framework/Services'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { ProjectGoalEntity } from '../../PSC/Meros.Planning.PSC';
import { Entity, is, Lite, MList, newMListElement, SearchMessage } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { Tabs, Tab } from 'react-bootstrap';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol';
import { FileImage } from '../../../../Framework/Extensions/Signum.Files/Components/FileImage';
import { StakeholderEntity } from '../../../Meros.Stakeholder/Meros.Stakeholder';
import PSCModal from '../../PSC/Templates/PSCModal';
import ProjectGoals from '../../PSC/Templates/ProjectGoals';
import { NavDropdown } from 'react-bootstrap';
import './BusinessCase.css'
import { downloadFile } from '../../../../Framework/Extensions/Signum.Files/Components/FileDownloader';
import HtmlViewer from '../../../Meros.Project/Templates/HtmlViewer';


export default function BusinessCase(p: { ctx: TypeContext<BusinessCaseEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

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
                <MarkdownLine ctx={ctx.subCtx(b => b.clientSummary)} />
              </div>
            </div>
          </fieldset>

          <div className="row">
            <div className="col-sm-6">
              <fieldset>
                <legend>{BusinessCaseMessage.ReasonsForTheProject.niceToString()}</legend>
                <MarkdownLine ctx={ctx.subCtx(b => b.reasons)} />
                <GoalsGrid ctx={ctx.subCtx(bc => bc.reasonGoals)} businessCase={ctx.value} />
              </fieldset>
            </div>
            <div className="col-sm-6">
              <fieldset>
                <legend>{BusinessCaseMessage.BenefitsAndResults.niceToString()}</legend>
                <MarkdownLine ctx={ctx.subCtx(b => b.expectedBenefits)} />
                <GoalsGrid ctx={ctx.subCtx(bc => bc.expectedBenefitsGoals)} businessCase={ctx.value} />
              </fieldset>
            </div>
          </div>
        </Tab>

        <Tab eventKey="costs" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.OptionsAndInvestment.niceToString()} >
          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.options)} />
            </div>
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.investmentCalculation)} />
            </div>
          </div>

        </Tab>

        <Tab eventKey="risks" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.RiskAssessment.niceToString()} >

          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.mainRisks)} />
            </div>
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.expectedNegativeSideEffect)} />
            </div>
          </div>
          <div className='mt-2'>{BusinessCaseEntity.nicePropertyName(bc => bc.mainRisks)}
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
          </div>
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
            formatters={{ 'Entity.Id': removeLinkFormatter(ctx.subCtx(c => c.risks), forceUpdate) }}
          />
        </Tab>

        <Tab eventKey="timeFrame" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.ProjectTimeFrame.niceToString()} >

          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.timeFrame)} />
            </div>
            <div className="col-sm-6">
              <div className=''>{MilestoneEntity.nicePluralName()}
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
                formatters={{ 'Entity.Id': removeLinkFormatter(ctx.subCtx(c => c.milestons), forceUpdate) }}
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
    <div className='mt-2'>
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
            { token: ProjectGoalEntity.token(pg => pg.entity.description) },
            { token: 'Entity.Id', displayName: '' },
          ],
          orderOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]

        }}
        formatters={{
          'Entity.Description': new Finder.CellFormatter((cell, cfc) => <HtmlViewer text={cell} />),
          'Entity.Id': removeLinkFormatter(ctx, forceUpdate)
        }}
      />
    </div>
  );
}

function removeLinkFormatter(ctx : TypeContext<MList<Lite<Entity>>>, onRefresh: () => void) {
  return (new Finder.CellFormatter((cell, cfc) => <a className='' href='#' onClick={e => {
      e.preventDefault();
      var item = ctx.value.single(i => is(cfc.row.entity, i.element));
      ctx.value.remove(item);
      ctx.findParentCtx(BusinessCaseEntity.typeName).value.modified = true;
      onRefresh();
    }} ><FontAwesomeIcon icon="x" fontSize="12" color="red" /></a>, false)
  );
}
