import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Finder } from '@framework/Finder'
import { useAPI, useVersion } from '@framework/Hooks'
import { ProjectEntity, MemberEntity, DomainState, ProjectPhase } from '../../Meros.Project/Meros.Project'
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
import { MyProjectsMessage } from './Meros.PortfolioExt.MyProjects'
import { DomainLabels } from '../DomainLabel/Templates/DomainLabel'
import { ProtocolClient } from '../../Meros.Protocol/ProtocolClient'

interface MilestoneInfo {
  milestone: Lite<MilestoneEntity>;
  projectId: string | number;
  name: string;
  targetDate: string | null;
  description: string | null;
  progress: number;
}

export default function MyMilestonesPart(p: CustomPartProps<Entity>): React.JSX.Element | string {
  const user = AuthClient.currentUser();
  const [version, updateVersion] = useVersion();

  const allMilestones = useAPI(() => ProtocolClient.API.getMilestonesInfo(), [version]);

  Navigator.useEntityChanged(ProjectEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(MilestoneEntity, () => updateVersion(), []);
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
    state: ProjectEntity.token(p => p.entity.state),
    progress: ProjectEntity.token(p => p.entity).expression<number>("Progress"),
    role: ProjectEntity.token(p => p.entity).expression<MemberEntity>("MyMember").append(r => r.role)
  }), [user, version]);

  const milestones = useAPI(() => user && projects && Finder.getResultTableTyped({
    queryName: MilestoneEntity,
    filterOptions: [
      { token: MilestoneEntity.token(m => m.entity.domain), operation: 'IsIn', value: projects.map(p => p.project) }
    ]
  }, {
    milestone: MilestoneEntity.token(m => m.entity),
    project: MilestoneEntity.token(m => m.domain),
    name: MilestoneEntity.token(m => m.entity.name),
    targetDate: MilestoneEntity.token(m => m.targetDate),
    description: MilestoneEntity.token(m => m.entity.description),
    progress: MilestoneEntity.token(m => m.entity.progress),
  }).then(list => list.map(m => softCast<MilestoneInfo>({
    milestone: m.milestone,
    projectId: m.project.id!,
    name: m.name,
    targetDate: m.targetDate,
    description: m.description,
    progress: m.progress,
  }))), [user, projects, version]);

  if (p.dashboardController.isLoading)
    return <span>{JavascriptMessage.loading.niceToString()}...</span>;

  if (projects === undefined || milestones === undefined || projectDashboard === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2 className='mt-3'>{MyProjectsMessage.YourProjects.niceToString()}</h2>
        <button
          type="button"
          className='btn btn-outline-secondary btn-sm'
          style={{ maxHeight: '40px' }}
          onClick={e => {
            e.preventDefault();
            ProtocolClient.API.exportMilestonesToExcel();
          }}
          disabled={allMilestones?.length === 0}
        >
          <FontAwesomeIcon icon="file-excel" className='me-2' />
          {MyProjectsMessage.ExportToExcel.niceToString()}
        </button>
      </div>
      <div className="pd-4" >
        <Accordion >
          {projects?.orderBy(p => p.name).map(prj => {
            let projectMilestones = milestones.filter(m => m.projectId == prj.project.id).orderBy(m => m.name.toLowerCase());
            let items = projectMilestones.length;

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
                          <span className='text-secondary'>{items} {MilestoneEntity.nicePluralName()}</span>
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
                <div className='d-flex justify-content-between align-items-center mb-2'>
                  <div>
                    <FontAwesomeIcon icon="flag-checkered" color='var(--bs-primary)' /> 
                    <strong className='ms-2'>{MilestoneEntity.nicePluralName()}</strong>
                    <span style={{ fontSize: '1rem' }}> ({projectMilestones.length})</span>
                  </div>
                  
                </div>
                {projectMilestones.length > 0 && (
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
                        {projectMilestones.map(m => {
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
                              }}>{MyProjectsMessage.ViewDetail.niceToString()}</LinkButton>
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
