import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Finder } from '@framework/Finder'
import { useAPI, useVersion } from '@framework/Hooks'
import { ProjectEntity, MemberEntity, ProjectPhase, DomainState } from '../../Meros.Project/Meros.Project'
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
import { ProjectClient } from '../../Meros.Project/ProjectClient'
import { CustomPartProps } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient'
import { LinkButton } from '@framework/Basics/LinkButton'
import { MyProjectsMessage } from './Meros.PortfolioExt.MyProjects'
import { ProjectWorkPackageEntity } from '../../Meros.PlanningProject/WorkPackage/Meros.PlanningProject.WorkPackage'
import { DomainLabels } from '../DomainLabel/Templates/DomainLabel'

interface TaskInfo {
  task: Lite<TaskEntity>;
  projectId: string | number;
  dueDate: string | null;
  priority?: string;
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

export default function MyProjectsPart(p: CustomPartProps<Entity>): React.JSX.Element | string {
  const user = AuthClient.currentUser();
  const [version, updateVersion] = useVersion(); 

  Navigator.useEntityChanged(ProjectEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(TaskEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(ProtocolPointEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(ProjectWorkPackageEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(MemberEntity, () => updateVersion(), []);

  const projectDashboard = Finder.useFetchLites({
    queryName: DashboardEntity,
    filterOptions: [{ token: DashboardEntity.token(d => d.entity.entityType?.entity?.cleanName), value: ProjectEntity.typeName }]
  })?.firstOrNull();

  const projects = useAPI(() => user && Finder.getResultTableTyped({
    queryName: ProjectEntity,
    filterOptions: [
      { token: ProjectEntity.token(prj => prj.entity).expression("InvolvedUsers").any(), value: user },
      { token: ProjectEntity.token(prj => prj.entity.state), value: DomainState.value("Active") }
    ]
  }, {
    project: ProjectEntity.token(p => p.entity),
    name: ProjectEntity.token(p => p.name),
    phase: ProjectEntity.token(p => p.entity.phase),
    progress: ProjectEntity.token(p => p.entity).expression<number>("Progress"),
    role: ProjectEntity.token(p => p.entity).expression<MemberEntity>("MyMember").append(r => r.role)
  }), [user, version]);

  const tasks = useAPI(() => user && projects && Finder.getResultTableTyped({
    queryName: TaskEntity,
    filterOptions: [
      { token: TaskEntity.token(t => t.entity.assignedTo), value: user },
      { token: TaskEntity.token(t => t.entity.createdFrom).hasValue(), operation: 'DistinctTo', value: true},
      { token: TaskEntity.token(t => t.entity.domain), operation: 'IsIn', value: projects.map(p => p.project) },
      { token: TaskEntity.token(t => t.state), operation: 'IsIn', value: [TaskState.value('Open'), TaskState.value('InProgress')] },
      //{ token: TaskEntity.token(t => t.dueDate), operation: 'LessThanOrEqual', value: DateTime.now().plus({ 'day': 1 }).toISODate() }
    ],
    orderOptions: [{ token: TaskEntity.token(t => t.dueDate), orderType: 'Ascending' }]
  }, {
    task: TaskEntity.token(t => t.entity),
    project: TaskEntity.token(t => t.domain),
    dueDate: TaskEntity.token(t => t.entity.dueDate),
    priority: TaskEntity.token(t => t.entity.priority),
  }).then(tasks => tasks.map(t => softCast<TaskInfo>({
    task: t.task,
    projectId: t.project.id!,
    dueDate: t.dueDate,
    priority: t.priority ? TaskPriority.niceToString(t.priority) : undefined,
    needsAttention: t.dueDate != null && t.dueDate < DateTime.now().toISO()
  }))), [user, projects, version]);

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
  }))), [user, projects, version]);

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
  }))), [user, projects, version]);

  if (p.dashboardController.isLoading)
    return <span>{JavascriptMessage.loading.niceToString()}...</span>;

  if (projects === undefined || tasks === undefined || protocolPoints === undefined || workPackages === undefined || projectDashboard === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <h2 className='mt-3'>{MyProjectsMessage.YourProjects.niceToString()}</h2>
      <div className="pd-4" >
        <Accordion >
          {projects?.orderBy(p => p.name).map(prj => {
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
                    <div className='d-flex me-3' style={{ justifyContent: 'center', alignItems: 'center', width: 50, height: 50, backgroundColor: 'var(--bs-success-border-subtle)' }}>
                      <FontAwesomeIcon icon="leaf" />
                    </div>
                    <div><LinkButton title={MyProjectsMessage.ShowDashboard.niceToString()} onClick={e => {
                      if (!projectDashboard) {
                        MessageModal.show({
                          title: MyProjectsMessage.DashboardNotFound.niceToString(),
                          message: MyProjectsMessage.ProjectDashboardNotFound.niceToString(),
                          buttons: 'ok'
                        });
                      } else {
                        AppContext.navigate(`/dashboard/${projectDashboard.id}?entity=${liteKey(prj.project)}`);
                      }
                    }}>
                      <strong>{prj.name}</strong>
                    </LinkButton>
                      <DomainLabels domain={prj.project} />
                      <div>
                        <div style={{ fontSize: '0.8rem' }}>
                          <span className='text-secondary'>{MyProjectsMessage.YourRole.niceToString()}: </span><strong>{getToString(prj.role)}</strong>
                          <span className='badge rounded-pill text-bg-primary ms-2'>{prj.phase && ProjectPhase.niceToString(prj.phase)}</span>
                          <span className='mx-5' >•</span>
                          <span className='text-secondary'>{items} {MyProjectsMessage.Items.niceToString()}</span>
                          {needAttentions > 0 && <>
                            <span className='mx-5' >•</span>
                           <strong className='text-danger'>{MyProjectsMessage.NeedsAttention0.niceToString(needAttentions)}</strong>
                          </>}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem' }}>
                    <div><small>{MyProjectsMessage.Progress.niceToString()}: {progress}</small></div>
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
                {projectProtocolPoints.map(pp => <TaskItem key={pp.protocolPoint.id} title={ProjectClient.stripHtml(pp.title)} dueDate={pp.dueDate ? DateTime.fromISO(pp.dueDate).plus({ day: 1 }).toISODate() : null} lite={pp.protocolPoint} />)}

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
          }}>{MyProjectsMessage.ViewDetail.niceToString()}</LinkButton>
        </div>
      </div>
    </div>);
}
