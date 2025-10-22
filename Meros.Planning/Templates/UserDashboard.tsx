import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Finder } from '@framework/Finder'
import { useAPI } from '@framework/Hooks'
import { ProjectEntity, MemberEntity } from '../../Meros.Project/Meros.Project'
import { TaskEntity, TaskState, TaskPriority } from '../../Meros.Tasks/Meros.Tasks'
import { ProtocolPointEntity, ProtocolPointState } from '../../Meros.Protocol/Meros.Protocol'
import { ProjectWorkPackageEntity } from '../WorkPackage/Meros.Planning.WorkPackage'
import { Entity, getToString, JavascriptMessage, Lite, liteKey, toLite } from '@framework/Signum.Entities'
import { DateTime } from 'luxon'
import { Accordion, ProgressBar } from 'react-bootstrap'
import { ResourcePlanMessage } from '../Meros.Planning'
import { classes, softCast } from '../../../Framework/Signum/React/Globals'
import { toNumberFormat } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { DashboardEntity } from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal'
import * as AppContext from "@framework/AppContext"

interface TaskInfo {
  task: Lite<TaskEntity>;
  projectId: string | number;
  dueDate: string | null;
  priority: string;
  needsAttention: boolean;
}

interface ProtocolPointInfo {
  protocolPoint: Lite<ProtocolPointEntity>;
  projectId: string | number;
  title: string;
  dueDate: string | null;
  needsAttention: boolean;
}

interface WorkPackageInfo {
  workPackage: Lite<ProjectWorkPackageEntity>;
  projectId: string | number;
  dueDate: string | null;
  needsAttention: boolean;
}

export default function UserDashboard(): React.JSX.Element | string {
  const user = AuthClient.currentUser();

  const userName = getToString(user) || 'User';
  const projectDashboard = Finder.useFetchLites({
    queryName: DashboardEntity,
    filterOptions: [{ token: DashboardEntity.token(d => d.entity.entityType?.entity?.cleanName), value: ProjectEntity.typeName }]
  })?.firstOrNull();

  const projects = useAPI(() => user && Finder.getResultTableTyped({
    queryName: ProjectEntity,
    filterOptions: [{ token: ProjectEntity.token(prj => prj.entity).expression("InvolvedUsers").any(), value: user }]
  }, {
    project: ProjectEntity.token(p => p.entity),
    name: ProjectEntity.token(p => p.name),
    phase: ProjectEntity.token(p => p.entity.phase),
    progress: ProjectEntity.token(p => p.entity).expression<number>("Progress"),
    role: ProjectEntity.token(p => p.entity).expression<MemberEntity>("MyMember").append(r => r.role)
  }), [user]);

  const tasks = useAPI(() => user && projects && Finder.getResultTableTyped({
    queryName: TaskEntity,
    filterOptions: [
      { token: TaskEntity.token(t => t.entity.assignedTo), value: user },
      { token: TaskEntity.token(t => t.entity.project), operation: 'IsIn', value: projects.map(p => p.project) },
      { token: TaskEntity.token(t => t.state), value: TaskState.value('Active') },
      //{ token: TaskEntity.token(t => t.dueDate), operation: 'LessThanOrEqual', value: DateTime.now().plus({ 'day': 1 }).toISODate() }
    ],
    orderOptions: [{ token: TaskEntity.token(t => t.dueDate), orderType: 'Ascending' }]
  }, {
    task: TaskEntity.token(t => t.entity),
    project: TaskEntity.token(t => t.project),
    dueDate: TaskEntity.token(t => t.entity.dueDate),
    priority: TaskEntity.token(t => t.entity.priority),
  }).then(tasks => tasks.map(t => softCast<TaskInfo>({
    task: t.task,
    projectId: t.project.id!,
    dueDate: t.dueDate,
    priority: TaskPriority.niceToString(t.priority ?? 'Medium'),
    needsAttention: t.dueDate != null && t.dueDate < DateTime.now().toISO()
  }))), [user, projects]);

  const protocolPoints = useAPI(() => user && projects && Finder.getResultTableTyped({
    queryName: ProtocolPointEntity,
    filterOptions: [
      { token: ProtocolPointEntity.token(p => p.entity.domain), operation: 'IsIn', value: projects.map(p => p.project) },
      { token: ProtocolPointEntity.token(p => p.responsible).cast(MemberEntity).append(m => m.user), value: user },
      //{ token: ProtocolPointEntity.token(p => p.deadline), operation: 'LessThanOrEqual', value: DateTime.now().plus({ 'day': 1 }).toISODate() },
      { token: ProtocolPointEntity.token(p => p.state), operation: 'IsIn', value: [ProtocolPointState.value('Open'), ProtocolPointState.value('InProgress')] }
    ]
  }, {
    protocolPoint: ProtocolPointEntity.token(pp => pp.entity),
    project: ProtocolPointEntity.token(pp => pp.domain),
    dueDate: ProtocolPointEntity.token(pp => pp.deadline),
    title: ProtocolPointEntity.token(pp => pp.entity.description),
  }).then(list => list.map(pp => softCast<ProtocolPointInfo>({
    protocolPoint: pp.protocolPoint,
    projectId: pp.project.id!,
    dueDate: pp.dueDate,
    title: pp.title,
    needsAttention: pp.dueDate != null && pp.dueDate < DateTime.now().toISO()
  }))), [user, projects]);

  const workPackages = useAPI(() => user && projects && Finder.getResultTableTyped({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [
      { token: ProjectWorkPackageEntity.token(w => w.entity.projectPlan.entity?.project), operation: 'IsIn', value: projects.map(p => p.project) },
      { token: ProjectWorkPackageEntity.token(w => w.entity.progress), operation: 'LessThan', value: 1 },
     // { token: ProjectWorkPackageEntity.token(w => w.entity.endDate), operation: 'LessThanOrEqual', value: DateTime.now().plus({ 'day': 1 }).toISODate() },
      { token: ProjectWorkPackageEntity.token(w => w.entity.assignedTo?.entity?.users).any().append(r => r.user), value: user },
    ]
  }, {
    workPackage: ProjectWorkPackageEntity.token(wp => wp.entity),
    project: ProjectWorkPackageEntity.token(wp => wp.entity.projectPlan.entity?.project),
    endDate: ProjectWorkPackageEntity.token(wp => wp.entity.endDate),
  }).then(list => list.map(wp => softCast<WorkPackageInfo>({
    workPackage: wp.workPackage,
    projectId: wp.project!.id!,
    dueDate: wp.endDate,
    needsAttention: wp.endDate != null && wp.endDate < DateTime.now().toISO()
  }))), [user, projects]);

  if (projects === undefined || tasks === undefined || protocolPoints === undefined || workPackages === undefined || projectDashboard === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div className="container mt-3">
      <div className="p-4 md-5 border-tertiary shadow-sm" style={{ backgroundColor: 'var(--bs-body-bg)' }}>
        <div className='d-flex align-items-center'>
          <div className='d-flex me-3' style={{ justifyContent: 'center', alignItems: 'center', width: 50, height: 50, backgroundColor: 'var(--bs-primary-bg-subtle)' }}>
            <FontAwesomeIcon icon="user" />
          </div>
          <div>
            <div>
              <strong>{DateTime.now().hour < 12 ? ResourcePlanMessage.GoodMorning0.niceToString(userName) : ResourcePlanMessage.GoodAfternoon0.niceToString(userName)}</strong>
            </div>
            <div className='text-secondary'>{ResourcePlanMessage.HeresYourWorkOverviewForToday.niceToString()}</div>
          </div>
        </div>
        <div className="row mt-3">
          <div className="col-sm-3">
            <div className="alert alert-primary text-center">
              <div><strong>{projects?.length}</strong></div>
              <div>{ResourcePlanMessage.ActiveProjects.niceToString()}</div>
            </div>
          </div>
          <div className="col-sm-3">
            <div className="alert alert-success text-center">
              <div><strong>{tasks?.length + (protocolPoints.length ?? 0) + (workPackages?.length ?? 0)}</strong></div>
              <div>{ResourcePlanMessage.TotalItems.niceToString()}</div>
            </div>
          </div>
          <div className="col-sm-3">
            <div className="alert alert-danger text-center">
              <div><strong>{tasks.filter(t => t.needsAttention).length + protocolPoints.filter(t => t.needsAttention).length + (workPackages?.filter(t => t.needsAttention).length ?? 0)}</strong></div>
              <div>{ResourcePlanMessage.NeedsAttention.niceToString()}</div>
            </div>
          </div>
          <div className="col-sm-3">
            <div className="alert alert-info text-center">
              <div><strong>{tasks.filter(t => !t.needsAttention).length + protocolPoints.filter(t => !t.needsAttention).length + (workPackages?.filter(t => !t.needsAttention).length ?? 0)}</strong></div>
              <div>{ResourcePlanMessage.OnTrack.niceToString()}</div>
            </div>
          </div>
        </div>
      </div>

      <h2 className='mt-3'>{ResourcePlanMessage.YourProjects.niceToString()}</h2>
      <div className="pd-4" >
        <Accordion >
          {projects?.map(prj => {
            let projectTasks = tasks.filter(t => t.projectId == prj.project.id);
            let taskColor = projectTasks.some(t => t.needsAttention) ? 'var(--bs-danger)' : undefined;
            let projectProtocolPoints = protocolPoints.filter(pp => pp.projectId == prj.project.id);
            let protocolPointColor = projectProtocolPoints.some(t => t.needsAttention) ? 'var(--bs-danger)' : undefined;
            let projectWorkPackages = workPackages.filter(wp => wp.projectId == prj.project.id);
            let wpColor = projectWorkPackages.some(t => t.needsAttention) ? 'var(--bs-danger)' : undefined;
            let items = projectTasks.length + projectProtocolPoints.length + projectWorkPackages.length;

            let needAttentions = projectTasks.filter(t => t.needsAttention).length +
              projectProtocolPoints.filter(pp => pp.needsAttention).length +
              projectWorkPackages.filter(wp => wp.needsAttention).length;

            let progress = toNumberFormat("P0").format(prj.progress);
            return (<Accordion.Item key={prj.project.id} className={"sf-accordion-element mb-3"} eventKey={prj.project.id?.toString()!} >
              <Accordion.Header>
                <div className='d-flex align-items-center justify-content-between w-100 pe-1'>
                  <div className='d-flex'>
                    <div className='d-flex me-3' style={{ justifyContent: 'center', alignItems: 'center', width: 50, height: 50, backgroundColor: 'var(--bs-success-bg-subtle)' }}>
                      <FontAwesomeIcon icon="leaf" />
                    </div>
                    <div><a href='#' onClick={e => {
                      e.preventDefault();
                      if (!projectDashboard) {
                        MessageModal.show({
                          title: 'Dashboard not found',
                          message: 'Project dashboard not found!',
                          buttons: 'ok'
                        });
                      } else {
                        AppContext.navigate(`/dashboard/${projectDashboard.id}?entity=${liteKey(prj.project)}`);
                      }
                    }}>
                      <strong>{prj.name}</strong>
                    </a>
                      <span className='badge rounded-pill text-bg-primary ms-2'>{prj.phase}</span>
                      <div>
                        <div style={{ fontSize: '0.8rem' }}>
                          <span className='text-secondary'>{ResourcePlanMessage.YourRole.niceToString()}: </span><strong>{getToString(prj.role)}</strong>
                          <span className='mx-5' >•</span>
                          <span className='text-secondary'>{items} {ResourcePlanMessage.Items.niceToString()}</span>
                          {needAttentions > 0 && <>
                            <span className='mx-5' >•</span>
                            <strong className='text-danger'>{needAttentions} {ResourcePlanMessage.NeedsAttention.niceToString()}</strong>
                          </>}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem' }}>
                    <div><small>{ResourcePlanMessage.Progress.niceToString()}: {progress}</small></div>
                    <div className='mt-1'>
                      <ProgressBar min={0} max={1} now={prj.progress} variant={'success'} style={{ height: 8 }}>{ }</ProgressBar>
                    </div>
                  </div>
                </div>
              </Accordion.Header>
              <Accordion.Body>
                <div>
                  <FontAwesomeIcon icon="file-text" color='var(--bs-primary)' /> <strong className='ms-2' style={{ color: protocolPointColor }}>{ProtocolPointEntity.nicePluralName()} </strong>
                  <span style={{ color: protocolPointColor, fontSize: '1rem' }}>({projectProtocolPoints.length ?? 0})</span>
                </div>
                {projectProtocolPoints.map(pp => <TaskItem key={pp.protocolPoint.id} title={stripHtml(pp.title)} dueDate={pp.dueDate} lite={pp.protocolPoint} />)}

                <div className='mt-4'>
                  <FontAwesomeIcon icon="check-square" color='var(--bs-success)' /> <strong className='ms-2' style={{ color: taskColor }}>{TaskEntity.nicePluralName()}</strong>
                  <span style={{ color: taskColor, fontSize: '1rem' }}> ({projectTasks.length ?? 0})</span>
                </div>
                {projectTasks.map(t => <TaskItem key={t.task.id} title={getToString(t.task)} dueDate={t.dueDate} lite={t.task} priority={t.priority} />)}

                <div className='mt-4'>
                  <FontAwesomeIcon icon="box" color='var(--bs-info)' /> <strong className='ms-2' style={{ color: wpColor }}>{ProjectWorkPackageEntity.nicePluralName()}</strong>
                  <span style={{ color: wpColor, fontSize: '1rem' }}> ({projectWorkPackages.length ?? 0})</span>
                </div>
                {projectWorkPackages.map(wp => <TaskItem key={wp.workPackage.id} title={getToString(wp.workPackage)} dueDate={wp.dueDate} lite={wp.workPackage} />)}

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
        {p.dueDate && <div className="d-flex ">
          <FontAwesomeIcon icon='calendar' />
          <span className="ms-2">{DateTime.fromISO(p.dueDate).toRelative()}</span>
        </div>}
      </div>
      <div className="d-flex p-2 justify-content-between ">
        <span className={classes("badge rounded-pill", needsAttention ? "text-bg-danger" : "text-bg-secondary")} ><small>{p.priority ?? TaskPriority.niceToString('Medium')}</small></span>
        <a href='#' onClick={e => {
          e.preventDefault();
          Navigator.view(p.lite);
        }}>{ResourcePlanMessage.ViewDetail.niceToString()}</a>
      </div>
    </div>);
}

function stripHtml(html: string) {
  let tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}
