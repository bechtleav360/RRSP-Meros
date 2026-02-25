import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Finder } from '@framework/Finder'
import { useAPI, useVersion } from '@framework/Hooks'
import { MemberEntity, DomainState } from '../../Meros.Project/Meros.Project'
import { MilestoneEntity } from '../../Meros.Protocol/Meros.Protocol'
import { Entity, getToString, JavascriptMessage, Lite, liteKey } from '@framework/Signum.Entities'
import { DateTime } from 'luxon'
import { Accordion, ProgressBar, Table } from 'react-bootstrap'
import { softCast } from '@framework/Globals'
import { toNumberFormat } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { DashboardEntity } from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'
import MessageModal from '@framework/Modals/MessageModal'
import * as AppContext from "@framework/AppContext"
import { ProjectClient } from '../../Meros.Project/ProjectClient'
import { CustomPartProps } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient'
import { LinkButton } from '@framework/Basics/LinkButton'
import { MyPortfoliosMessage } from './Meros.PortfolioExt.MyPortfolios'
import { DomainLabels } from '../DomainLabel/Templates/DomainLabel'
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio'

interface MilestoneInfo {
  milestone: Lite<MilestoneEntity>;
  portfolioId: string | number;
  name: string;
  targetDate: string | null;
  description: string | null;
  progress: number;
}

export default function MyPortfoliosMilestonePart(p: CustomPartProps<Entity>): React.JSX.Element | string {
  const user = AuthClient.currentUser();
  const [version, updateVersion] = useVersion();

  Navigator.useEntityChanged(PortfolioEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(MilestoneEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(MemberEntity, () => updateVersion(), []);

  const portfolioDashboard = Finder.useFetchLites({
    queryName: DashboardEntity,
    filterOptions: [{ token: DashboardEntity.token(d => d.entity.entityType?.entity?.cleanName), value: PortfolioEntity.typeName }]
  })?.firstOrNull();

  const portfolios = useAPI(() => user && Finder.getResultTableTyped({
    queryName: PortfolioEntity,
    filterOptions: [
      { token: PortfolioEntity.token(pf => pf.entity).expression("InvolvedUsers").any(), value: user },
      { token: PortfolioEntity.token(pf => pf.entity.state), value: DomainState.value("Active") }
    ]
  }, {
    portfolio: PortfolioEntity.token(p => p.entity),
    name: PortfolioEntity.token(p => p.name),
    state: PortfolioEntity.token(p => p.entity.state),
    progress: PortfolioEntity.token(p => p.entity).expression<number>("Progress"),
    role: PortfolioEntity.token(p => p.entity).expression<MemberEntity>("MyMember").append(r => r.role)
  }), [user, version]);

  const milestones = useAPI(() => user && portfolios && Finder.getResultTableTyped({
    queryName: MilestoneEntity,
    filterOptions: [
      { token: MilestoneEntity.token(m => m.entity.domain), operation: 'IsIn', value: portfolios.map(p => p.portfolio) }
    ]
  }, {
    milestone: MilestoneEntity.token(m => m.entity),
    portfolio: MilestoneEntity.token(m => m.domain),
    name: MilestoneEntity.token(m => m.entity.name),
    targetDate: MilestoneEntity.token(m => m.targetDate),
    description: MilestoneEntity.token(m => m.entity.description),
    progress: MilestoneEntity.token(m => m.entity.progress),
  }).then(list => list.map(m => softCast<MilestoneInfo>({
    milestone: m.milestone,
    portfolioId: m.portfolio.id!,
    name: m.name,
    targetDate: m.targetDate,
    description: m.description,
    progress: m.progress,
  }))), [user, portfolios, version]);

  if (p.dashboardController.isLoading)
    return <span>{JavascriptMessage.loading.niceToString()}...</span>;

  if (portfolios === undefined || milestones === undefined || portfolioDashboard === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <div className='d-flex justify-content-between align-items-center mt-3'>
        <h2>{MyPortfoliosMessage.YourPortfolios.niceToString()}</h2>
      </div>
      <div className="pd-4" >
        <Accordion >
          {portfolios?.orderBy(p => p.name).map(pf => {
            let portfolioMilestones = milestones.filter(m => m.portfolioId == pf.portfolio.id).orderBy(m => m.name.toLowerCase());
            let items = portfolioMilestones.length;

            let progress = toNumberFormat("P0").format(pf.progress);
            return (<Accordion.Item key={pf.portfolio.id} className={"sf-accordion-element mb-3"} eventKey={pf.portfolio.id?.toString()!} >
              <Accordion.Header>
                <div className='d-flex align-items-center justify-content-between w-100 pe-1'>
                  <div className='d-flex'>
                    <div className='d-flex me-3' style={{ justifyContent: 'center', alignItems: 'center', width: 50, height: 50, backgroundColor: 'var(--bs-success-border-subtle)' }}>
                      <FontAwesomeIcon icon="trees" />
                    </div>
                    <div><LinkButton title={MyPortfoliosMessage.ShowDashboard.niceToString()} onClick={e => {
                      if (!portfolioDashboard) {
                        MessageModal.show({
                          title: MyPortfoliosMessage.DashboardNotFound.niceToString(),
                          message: MyPortfoliosMessage.PortfolioDashboardNotFound.niceToString(),
                          buttons: 'ok'
                        });
                      } else {
                        AppContext.navigate(`/dashboard/${portfolioDashboard.id}?entity=${liteKey(pf.portfolio)}`);
                      }
                    }}>
                      <strong>{pf.name}</strong>
                    </LinkButton>
                      <DomainLabels domain={pf.portfolio} />
                      <div>
                        <div style={{ fontSize: '0.8rem' }}>
                          <span className='text-secondary'>{MyPortfoliosMessage.YourRole.niceToString()}: </span><strong>{getToString(pf.role)}</strong>
                          <span className='mx-5' >•</span>
                          <span className='text-secondary'>{items} {MilestoneEntity.nicePluralName()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem' }}>
                    <div><small>{MyPortfoliosMessage.Progress.niceToString()}: {progress}</small></div>
                    <div className='mt-1'>
                      <ProgressBar min={0} max={1} now={pf.progress} variant={'success'} style={{ height: 8 }}>{ }</ProgressBar>
                    </div>
                  </div>
                </div>
              </Accordion.Header>
              <Accordion.Body>
                <div className='d-flex justify-content-between align-items-center mb-2'>
                  <div>
                    <FontAwesomeIcon icon="flag-checkered" color='var(--bs-primary)' />
                    <strong className='ms-2'>{MilestoneEntity.nicePluralName()}</strong>
                    <span style={{ fontSize: '1rem' }}> ({portfolioMilestones.length})</span>
                  </div>
                </div>
                {portfolioMilestones.length > 0 && (
                  <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    <Table striped bordered hover className='mt-3'>
                      <thead style={{ position: 'sticky', top: 0, backgroundColor: 'var(--bs-table-bg)', zIndex: 1 }}>
                        <tr>
                          <th style={{ width: '30%' }}>{MilestoneEntity.nicePropertyName(m => m.name)}</th>
                          <th style={{ width: '40%' }}>{MilestoneEntity.nicePropertyName(m => m.description)}</th>
                          <th style={{ width: '10%' }}>{MilestoneEntity.nicePropertyName(m => m.targetDate)}</th>
                          <th style={{ width: '10%' }}>{MilestoneEntity.nicePropertyName(m => m.progress)}</th>
                          <th style={{ width: '10%' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolioMilestones.map(m => {
                          const description = ProjectClient.stripHtml(m.description!);
                          const truncatedDescription = description.length > 70 ? description.substring(0, 70) + '...' : description;
                          const truncatedName = m.name.length > 70 ? m.name.substring(0, 70) + '...' : m.name;
                          return (
                          <tr key={m.milestone.id}>
                            <td style={{ width: '30%' }} title={m.name}><strong>{truncatedName}</strong></td>
                            <td style={{ width: '40%' }} title={description}>{truncatedDescription}</td>
                            <td style={{ width: '10%' }}>
                              {m.targetDate && DateTime.fromISO(m.targetDate).toFormat('dd/MM/yyyy')}
                            </td>
                            <td style={{ width: '10%' }}>{toNumberFormat("P2").format(m.progress)}</td>
                            <td style={{ width: '10%' }}>
                              <LinkButton title={undefined} onClick={e => {
                                Navigator.view(m.milestone);
                              }}>{MyPortfoliosMessage.ViewDetail.niceToString()}</LinkButton>
                            </td>
                          </tr>
                        )})}
                      </tbody>
                    </Table>
                  </div>
                )}
              </Accordion.Body>
            </Accordion.Item>);
          })}
        </Accordion>
      </div>
    </div>
  );
}
