import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Finder } from '@framework/Finder'
import { useAPI, useVersion } from '@framework/Hooks'
import { TaskEntity, TaskState, TaskPriority } from '../../Meros.Tasks/Meros.Tasks'
import { ProtocolPointEntity, ProtocolPointState } from '../../Meros.Protocol/Meros.Protocol'
import { Entity, getToString, JavascriptMessage, Lite, liteKey, toLite } from '@framework/Signum.Entities'
import { DateTime } from 'luxon'
import { Accordion, ProgressBar } from 'react-bootstrap'
import { classes, softCast } from '@framework/Globals'
import { toNumberFormat } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { DashboardEntity } from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'
import MessageModal from '@framework/Modals/MessageModal'
import * as AppContext from "@framework/AppContext"
import { CustomPartProps } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient'
import { LinkButton } from '@framework/Basics/LinkButton'
import { DomainState, MemberEntity } from '../../Meros.Project/Meros.Project'
import { MyPortfoliosMessage } from './Meros.PortfolioExt.MyPortfolios'
import { ProjectClient } from '../../Meros.Project/ProjectClient'
import { DomainLabels } from '../DomainLabel/Templates/DomainLabel'
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio'
interface TaskInfo {
  task: Lite<TaskEntity>;
  portfolioId: string | number;
  dueDate: string | null;
  priority?: string;
  needsAttention: boolean;
}
interface ProtocolPointInfo {
  protocolPoint: Lite<ProtocolPointEntity>;
  portfolioId: string | number;
  title: string;
  dueDate: string | null;
  needsAttention: boolean;
}

export default function MyPortfoliosPart(p: CustomPartProps<Entity>): React.JSX.Element | string {
  const user = AuthClient.currentUser();
  const [version, updateVersion] = useVersion();

  Navigator.useEntityChanged(PortfolioEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(TaskEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(ProtocolPointEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(MemberEntity, () => updateVersion(), []);

  const portfolioDashboard = Finder.useFetchLites({
    queryName: DashboardEntity,
    filterOptions: [{ token: DashboardEntity.token(d => d.entity.entityType?.entity?.cleanName), value: PortfolioEntity.typeName }]
  })?.firstOrNull();

  const portfolios = useAPI(() => user && Finder.getResultTableTyped({
    queryName: PortfolioEntity,
    filterOptions: [
      { token: PortfolioEntity.token(prg => prg.entity).expression("InvolvedUsers").any(), value: user },
      { token: PortfolioEntity.token(prg => prg.entity.state), value: DomainState.value("Active") }
    ]
  }, {
    portfolio: PortfolioEntity.token(p => p.entity),
    name: PortfolioEntity.token(p => p.name),
    progress: PortfolioEntity.token(p => p.entity).expression<number>("Progress"),
    role: PortfolioEntity.token(p => p.entity).expression<MemberEntity>("MyMember").append(r => r.role)
  }), [user, version]);

  const tasks = useAPI(() => user && portfolios && Finder.getResultTableTyped({
    queryName: TaskEntity,
    filterOptions: [
      { token: TaskEntity.token(t => t.entity.assignedTo), value: user },
      { token: TaskEntity.token(t => t.entity.createdFrom).hasValue(), operation: 'DistinctTo', value: true },
      { token: TaskEntity.token(t => t.entity.domain), operation: 'IsIn', value: portfolios.map(p => p.portfolio) },
      { token: TaskEntity.token(t => t.state), operation: 'IsIn', value: [TaskState.value('Open'), TaskState.value('InProgress')] },
      //{ token: TaskEntity.token(t => t.dueDate), operation: 'LessThanOrEqual', value: DateTime.now().plus({ 'day': 1 }).toISODate() }
    ],
    orderOptions: [{ token: TaskEntity.token(t => t.dueDate), orderType: 'Ascending' }]
  }, {
    task: TaskEntity.token(t => t.entity),
    portfolio: TaskEntity.token(t => t.domain),
    dueDate: TaskEntity.token(t => t.entity.dueDate),
    priority: TaskEntity.token(t => t.entity.priority),
  }).then(tasks => tasks.map(t => softCast<TaskInfo>({
    task: t.task,
    portfolioId: t.portfolio.id!,
    dueDate: t.dueDate,
    priority: t.priority ? TaskPriority.niceToString(t.priority) : undefined,
    needsAttention: t.dueDate != null && t.dueDate < DateTime.now().toISO()
  }))), [user, portfolios, version]);

  const protocolPoints = useAPI(() => user && portfolios && Finder.getResultTableTyped({
    queryName: ProtocolPointEntity,
    filterOptions: [
      { token: ProtocolPointEntity.token(p => p.entity.domain), operation: 'IsIn', value: portfolios.map(p => p.portfolio) },
      { token: ProtocolPointEntity.token(p => p.responsible).cast(MemberEntity).append(m => m.user), value: user },
      //{ token: ProtocolPointEntity.token(p => p.deadline), operation: 'LessThanOrEqual', value: DateTime.now().plus({ 'day': 1 }).toISODate() },
      { token: ProtocolPointEntity.token(p => p.state), operation: 'IsIn', value: [ProtocolPointState.value('Open'), ProtocolPointState.value('InProgress')] }
    ]
  }, {
    protocolPoint: ProtocolPointEntity.token(pp => pp.entity),
    portfolio: ProtocolPointEntity.token(pp => pp.domain),
    dueDate: ProtocolPointEntity.token(pp => pp.deadline),
    title: ProtocolPointEntity.token(pp => pp.entity.description),
  }).then(list => list.map(pp => softCast<ProtocolPointInfo>({
    protocolPoint: pp.protocolPoint,
    portfolioId: pp.portfolio.id!,
    dueDate: pp.dueDate,
    title: pp.title,
    needsAttention: pp.dueDate != null && pp.dueDate < DateTime.now().toISO()
  }))), [user, portfolios, version]);

  if (p.dashboardController.isLoading)
    return <span>{JavascriptMessage.loading.niceToString()}...</span>;

  if (portfolios === undefined || tasks === undefined || protocolPoints === undefined || portfolioDashboard === undefined)
    return JavascriptMessage.loading.niceToString();
  return (
    <div>
      <h2 className='mt-3'>{MyPortfoliosMessage.YourPortfolios.niceToString()}</h2>
      <div className="pd-4" >
        <Accordion >
          {portfolios?.orderBy(p => p.name).map(prt => {
            let portfolioTasks = tasks.filter(t => t.portfolioId == prt.portfolio.id);
            let taskColor = portfolioTasks.some(t => t.needsAttention) ? 'var(--bs-danger)' : undefined;
            let portfolioProtocolPoints = protocolPoints.filter(pp => pp.portfolioId == prt.portfolio.id);
            let protocolPointColor = portfolioProtocolPoints.some(t => t.needsAttention) ? 'var(--bs-danger)' : undefined;
            let items = portfolioTasks.length + portfolioProtocolPoints.length;

            let needAttentions = portfolioTasks.filter(t => t.needsAttention).length +
              portfolioProtocolPoints.filter(pp => pp.needsAttention).length;

            let progress = toNumberFormat("P0").format(prt.progress);
            return (<Accordion.Item key={prt.portfolio.id} className={"sf-accordion-element mb-3"} eventKey={prt.portfolio.id?.toString()!} >
              <Accordion.Header>
                <div className='d-flex align-items-center justify-content-between w-100 pe-1'>
                  <div className='d-flex'>
                    <div className='d-flex me-3' style={{ justifyContent: 'center', alignItems: 'center', width: 50, height: 50, backgroundColor: 'var(--bs-success-border-subtle)' }}>
                      <FontAwesomeIcon icon="trees" />
                    </div>
                    <div>
                      <div>
                        <LinkButton title={MyPortfoliosMessage.ShowDashboard.niceToString()} onClick={e => {
                          if (!portfolioDashboard) {
                            MessageModal.show({
                              title: MyPortfoliosMessage.DashboardNotFound.niceToString(),
                              message: MyPortfoliosMessage.PortfolioDashboardNotFound.niceToString(),
                              buttons: 'ok'
                            });
                          } else {
                            AppContext.navigate(`/dashboard/${portfolioDashboard.id}?entity=${liteKey(prt.portfolio)}`);
                          }
                        }}>
                          <strong>{prt.name}</strong>
                        </LinkButton>
                        <DomainLabels domain={prt.portfolio} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.8rem' }}>
                          <span className='text-secondary'>{MyPortfoliosMessage.YourRole.niceToString()}: </span><strong>{getToString(prt.role)}</strong>
                          <span className='mx-5' >•</span>
                          <span className='text-secondary'>{items} {MyPortfoliosMessage.Items.niceToString()}</span>
                          {needAttentions > 0 && <>
                            <span className='mx-5' >•</span>
                            <strong className='text-danger'>{MyPortfoliosMessage.NeedsAttention0.niceToString(needAttentions)}</strong>
                          </>}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem' }}>
                    <div><small>{MyPortfoliosMessage.Progress.niceToString()}: {progress}</small></div>
                    <div className='mt-1'>
                      <ProgressBar min={0} max={1} now={prt.progress} variant={'success'} style={{ height: 8 }}>{ }</ProgressBar>
                    </div>
                  </div>
                </div>
              </Accordion.Header>
              <Accordion.Body>
                <div>
                  <FontAwesomeIcon icon="file-text" color='var(--bs-primary)' /> <strong className='ms-2' style={{ color: protocolPointColor }}>{ProtocolPointEntity.nicePluralName()} </strong>
                  <span style={{ color: protocolPointColor, fontSize: '1rem' }}>({portfolioProtocolPoints.length ?? 0})</span>
                </div>
                {portfolioProtocolPoints.map(pp => <TaskItem key={pp.protocolPoint.id} title={ProjectClient.stripHtml(pp.title)} dueDate={pp.dueDate ? DateTime.fromISO(pp.dueDate).plus({ day: 1 }).toISODate() : null} lite={pp.protocolPoint} />)}

                <div className='mt-4'>
                  <FontAwesomeIcon icon="check-square" color='var(--bs-success)' /> <strong className='ms-2' style={{ color: taskColor }}>{TaskEntity.nicePluralName()}</strong>
                  <span style={{ color: taskColor, fontSize: '1rem' }}> ({portfolioTasks.length ?? 0})</span>
                </div>
                {portfolioTasks.map(t => <TaskItem key={t.task.id} title={getToString(t.task)} dueDate={t.dueDate} lite={t.task} priority={t.priority} />)}
              </Accordion.Body>
            </Accordion.Item>);
          })}
        </Accordion>
      </div>
    </div>
  );
}

function TaskItem(p: { title: string, dueDate: string | null, priority?: string, lite: Lite<Entity> }) {
  let needsAttention = p.dueDate && p.dueDate < DateTime.now().toISO();
  return (
    <div className="card mt-2" style={{ color: needsAttention ? 'var(--bs-danger)' : undefined, fontSize: '1rem' }}>
      <div className="d-flex p-2 justify-content-between align-items-center ">
        <strong className="">{p.title}</strong>
        <div className="d-flex align-items-center gap-5">
          {p.priority && <div className="d-flex align-items-center">
            <span className="text-secondary me-2">{TaskEntity.nicePropertyName(t => t.priority)}:</span>
            <span className={classes("badge rounded-pill", needsAttention ? "text-bg-danger" : "text-bg-secondary")}>
              <small>{p.priority}</small>
            </span>
          </div>}
          {p.dueDate && <div className="d-flex ">
            <FontAwesomeIcon icon='calendar' />
            <span className="ms-2">{DateTime.fromISO(p.dueDate).toRelative()}</span>
          </div>}
          <LinkButton title={undefined} onClick={e => {
            Navigator.view(p.lite);
          }}>{MyPortfoliosMessage.ViewDetail.niceToString()}</LinkButton>
        </div>
      </div>
    </div>);
}
