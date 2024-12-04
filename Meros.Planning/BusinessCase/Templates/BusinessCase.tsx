import * as React from 'react'
import { TypeContext, EntityLine } from '@framework/Lines'
import { BusinessCaseEntity, BusinessCaseMessage } from '../Meros.Planning.BusinessCase';
import * as Services from '@framework/Services'
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { ProjectGoalEntity } from '../../PSC/Meros.Planning.PSC';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { Tabs, Tab } from 'react-bootstrap';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol';
import { NavDropdown } from 'react-bootstrap';
import './BusinessCase.css'
import { downloadFile } from '../../../../Framework/Extensions/Signum.Files/Components/FileDownloader';
import { PSCGrid, ProjectPartGrid } from './ProjectPartGrid'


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
                <div className='mt-2'>
                  <PSCGrid ctx={ctx.subCtx(bc => bc.reasonGoals)} type={ProjectGoalEntity} parentEntity={ctx.value} />
                </div>
              </fieldset>
            </div>
            <div className="col-sm-6">
              <fieldset>
                <legend>{BusinessCaseMessage.BenefitsAndResults.niceToString()}</legend>
                <MarkdownLine ctx={ctx.subCtx(b => b.expectedBenefits)} />
                <div className='mt-2'>
                  <PSCGrid ctx={ctx.subCtx(bc => bc.expectedBenefitsGoals)} type={ProjectGoalEntity} parentEntity={ctx.value} />
                </div>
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

          <div className='mt-2'>
            <ProjectPartGrid ctx={ctx.subCtx(bc => bc.risks)} type={ProjectRiskEntity} parentEntity={ctx.value} columns={[
              { token: ProjectRiskEntity.token(r => r.riskNumber) },
              { token: ProjectRiskEntity.token(r => r.type) },
              { token: ProjectRiskEntity.token(r => r.title) },
              { token: ProjectRiskEntity.token(r => r.probability) },
              { token: ProjectRiskEntity.token(r => r.impact) },
            ]} />
          </div>
        </Tab>

        <Tab eventKey="timeFrame" className="bc-tab-vertical-scroll" title={BusinessCaseMessage.ProjectTimeFrame.niceToString()} >

          <div className="row">
            <div className="col-sm-6">
              <MarkdownLine ctx={ctx.subCtx(b => b.timeFrame)} />
            </div>
            <div className="col-sm-6">
              <ProjectPartGrid ctx={ctx.subCtx(bc => bc.milestons)} type={MilestoneEntity} parentEntity={ctx.value} columns={[
                { token: MilestoneEntity.token(r => r.name) },
                { token: MilestoneEntity.token(r => r.entity.description) },
              ]} />
            </div>
          </div>
        </Tab>
      </Tabs>
    </div>
  );
}
