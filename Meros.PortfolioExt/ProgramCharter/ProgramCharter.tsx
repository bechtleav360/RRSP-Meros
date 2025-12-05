import * as React from 'react'
import { Tabs, Tab } from 'react-bootstrap';
import './ProgramBusinessCase.css'
import { RiskEntity } from '../../Meros.Risk/Meros.Risk';
import { MilestoneEntity } from '../../Meros.Protocol/Meros.Protocol';
import { GoalEntity } from '../../Meros.PlanningProject/PSC/Meros.PlanningProject.PSC';
import PSCModal from '../../Meros.PlanningProject/PSC/Templates/PSCModal';
import HtmlEditorLine from '../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';
import { StakeholderEntity } from '../../Meros.Stakeholder/Meros.Stakeholder';
import GoalsPSC from '../../Meros.PlanningProject/PSC/Templates/GoalsPSC';
import { ProgramCharterEntity, ProgramCharterMessage } from './Meros.PortfolioExt.ProgramCharter';
import { ProgramBusinessCaseMessage } from '../ProgramBusinessCase/Meros.PortfolioExt.ProgramBusinessCase';
import { EntityLine, FontAwesomeIcon, TypeContext } from '../../../Framework/Signum/React/Lines';
import { SearchControl } from '../../../Framework/Signum/React/Search';

export default function ProgramCharter(p: { ctx: TypeContext<ProgramCharterEntity> }): React.JSX.Element | string {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>
      <Tabs id="appTabs" defaultActiveKey="basic" >
        <Tab eventKey="basic" className="pbc-tab-vertical-scroll" title={ProgramCharterMessage.BasicData.niceToString()} >
          <div className="col-sm-3">
            <EntityLine ctx={ctx.subCtx(b => b.program)} readOnly view={false} />
          </div>
          <HtmlEditorLine ctx={ctx.subCtx(b => b.programVision)} />
          <HtmlEditorLine ctx={ctx.subCtx(b => b.justification)} />
          <HtmlEditorLine ctx={ctx.subCtx(b => b.businessContext)} />
          <HtmlEditorLine ctx={ctx.subCtx(b => b.scope)} />
          <HtmlEditorLine ctx={ctx.subCtx(b => b.exclusions)} />
          <HtmlEditorLine ctx={ctx.subCtx(b => b.successCriteria)} />
        </Tab>

        <Tab eventKey="goal" className="pbc-tab-vertical-scroll" title={GoalEntity.nicePluralName()} >
          <SearchControl
            create={false}
            hideFullScreenButton

            findOptions={{
              queryName: GoalEntity,
              filterOptions: [{ token: GoalEntity.token(r => r.domain), value: ctx.value.program, frozen: true }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions:
                [
                  { token: GoalEntity.token(pg => pg.entity).expression("UniqID"), displayName: 'Id' },
                  { token: GoalEntity.token(pg => pg.title) },
                ],
              orderOptions: [{ token: GoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
            }}
            extraButtons={sc => [{
              button: <button className="btn btn-tertiary"
                title={ProgramBusinessCaseMessage.EditGoals.niceToString()}
                type="button"
                onClick={async e => {
                  e.preventDefault();
                  PSCModal.show(GoalEntity.nicePluralName(), ref => <GoalsPSC domain={ctx.value.program} innerRef={ref} />)
                    .then(r => sc.doSearch({ force: true }));
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="edit" /> {ProgramBusinessCaseMessage.EditGoals.niceToString()}
              </button>,
              order: -1
            }]}
          />
        </Tab>

        <Tab eventKey="direction" className="pbc-tab-vertical-scroll" title={ProgramCharterMessage.ProgramApproach.niceToString()} >
          <HtmlEditorLine ctx={ctx.subCtx(b => b.benefits)} />
          <HtmlEditorLine ctx={ctx.subCtx(b => b.programControl)} />
          <HtmlEditorLine ctx={ctx.subCtx(b => b.escalation)} />
        </Tab>

        <Tab eventKey="stakeholder" className="pbc-tab-vertical-scroll" title={StakeholderEntity.nicePluralName()} >
          <SearchControl
            findOptions={{
              queryName: StakeholderEntity,
              filterOptions: [{ token: StakeholderEntity.token(r => r.domain), value: ctx.value.program, frozen: true }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions:
                [
                  { token: StakeholderEntity.token(s => s.name) },
                  { token: StakeholderEntity.token(s => s.role) },
                  { token: StakeholderEntity.token(s => s.degreeOfAffectedness) },
                  { token: StakeholderEntity.token(s => s.typeOfAffectedness) },
                ]
            }}
          />
        </Tab>

        <Tab eventKey="milestone" className="pbc-tab-vertical-scroll" title={MilestoneEntity.nicePluralName()} >
          <SearchControl
            findOptions={{
              queryName: MilestoneEntity,
              filterOptions: [{ token: MilestoneEntity.token(r => r.domain), value: ctx.value.program, frozen: true }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions:
                [
                  { token: MilestoneEntity.token(r => r.name) },
                  { token: MilestoneEntity.token(r => r.targetDate) },
                ]
            }}
          />
        </Tab>

        <Tab eventKey="risks" className="pbc-tab-vertical-scroll" title={RiskEntity.nicePluralName()} >
          <SearchControl
            findOptions={{
              queryName: RiskEntity,
              filterOptions: [{ token: RiskEntity.token(r => r.domain), value: ctx.value.program, frozen: true }],
              columnOptionsMode: 'ReplaceAll',
              columnOptions:
                [
                  { token: RiskEntity.token(r => r.riskNumber) },
                  { token: RiskEntity.token(r => r.type) },
                  { token: RiskEntity.token(r => r.title) },
                  { token: RiskEntity.token(r => r.probability) },
                  { token: RiskEntity.token(r => r.impact) },
                ]
            }}
          />
        </Tab>
      </Tabs>
    </div>
  );
}
