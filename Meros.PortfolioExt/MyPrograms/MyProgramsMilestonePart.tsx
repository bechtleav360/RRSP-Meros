import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Finder } from '@framework/Finder'
import { useAPI, useVersion } from '@framework/Hooks'
import { MemberEntity, DomainState, ProjectPhase } from '../../Meros.Project/Meros.Project'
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
import { MyProgramsMessage } from './Meros.PortfolioExt.MyPrograms'
import { DomainLabels } from '../DomainLabel/Templates/DomainLabel'
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program'

interface MilestoneInfo {
  milestone: Lite<MilestoneEntity>;
  programId: string | number;
  name: string;
  targetDate: string | null;
  description: string | null;
  progress: number;
}

export default function MyProgramsMilestonePart(p: CustomPartProps<Entity>): React.JSX.Element | string {
  const user = AuthClient.currentUser();
  const [version, updateVersion] = useVersion();

  Navigator.useEntityChanged(ProgramEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(MilestoneEntity, () => updateVersion(), []);
  Navigator.useEntityChanged(MemberEntity, () => updateVersion(), []);

 
  const programDashboard = Finder.useFetchLites({
    queryName: DashboardEntity,
    filterOptions: [{ token: DashboardEntity.token(d => d.entity.entityType?.entity?.cleanName), value: ProgramEntity.typeName }]
  })?.firstOrNull();

  const programs = useAPI(() => user && Finder.getResultTableTyped({
    queryName: ProgramEntity,
    filterOptions: [
      { token: ProgramEntity.token(pg => pg.entity).expression("InvolvedUsers").any(), value: user },
      { token: ProgramEntity.token(pg => pg.entity.state), value: DomainState.value("Active") }
    ]
  }, {
    program: ProgramEntity.token(p => p.entity),
    name: ProgramEntity.token(p => p.name),
    phase: ProgramEntity.token(p => p.entity.phase),
    state: ProgramEntity.token(p => p.entity.state),
    progress: ProgramEntity.token(p => p.entity).expression<number>("Progress"),
    role: ProgramEntity.token(p => p.entity).expression<MemberEntity>("MyMember").append(r => r.role)
  }), [user, version]);

  const milestones = useAPI(() => user && programs && Finder.getResultTableTyped({
    queryName: MilestoneEntity,
    filterOptions: [
      { token: MilestoneEntity.token(m => m.entity.domain), operation: 'IsIn', value: programs.map(p => p.program) }
    ]
  }, {
    milestone: MilestoneEntity.token(m => m.entity),
    program: MilestoneEntity.token(m => m.domain),
    name: MilestoneEntity.token(m => m.entity.name),
    targetDate: MilestoneEntity.token(m => m.targetDate),
    description: MilestoneEntity.token(m => m.entity.description),
    progress: MilestoneEntity.token(m => m.entity.progress),
  }).then(list => list.map(m => softCast<MilestoneInfo>({
    milestone: m.milestone,
    programId: m.program.id!,
    name: m.name,
    targetDate: m.targetDate,
    description: m.description,
    progress: m.progress,
  }))), [user, programs, version]);

  if (p.dashboardController.isLoading)
    return <span>{JavascriptMessage.loading.niceToString()}...</span>;

  if (programs === undefined || milestones === undefined || programDashboard === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <h2 className='mt-3'>{MyProgramsMessage.YourPrograms.niceToString()}</h2>
      <div className="pd-4" >
        <Accordion >
          {programs?.orderBy(p => p.name).map(pg => {
            let programMilestones = milestones.filter(m => m.programId == pg.program.id).orderBy(m => m.name.toLowerCase());
            let items = programMilestones.length;

            let progress = toNumberFormat("P0").format(pg.progress);
            return (<Accordion.Item key={pg.program.id} className={"sf-accordion-element mb-3"} eventKey={pg.program.id?.toString()!} >
              <Accordion.Header>
                <div className='d-flex align-items-center justify-content-between w-100 pe-1'>
                  <div className='d-flex'>
                    <div className='d-flex me-3' style={{ justifyContent: 'center', alignItems: 'center', width: 50, height: 50, backgroundColor: 'var(--bs-success-border-subtle)' }}>
                      <FontAwesomeIcon icon="tree" />
                    </div>
                    <div><LinkButton title={MyProgramsMessage.ShowDashboard.niceToString()} onClick={e => {
                      if (!programDashboard) {
                        MessageModal.show({
                          title: MyProgramsMessage.DashboardNotFound.niceToString(),
                          message: MyProgramsMessage.ProgramDashboardNotFound.niceToString(),
                          buttons: 'ok'
                        });
                      } else {
                        AppContext.navigate(`/dashboard/${programDashboard.id}?entity=${liteKey(pg.program)}`);
                      }
                    }}>
                      <strong>{pg.name}</strong>
                    </LinkButton>
                      <DomainLabels domain={pg.program} />
                      <div>
                        <div style={{ fontSize: '0.8rem' }}>
                          <span className='text-secondary'>{MyProgramsMessage.YourRole.niceToString()}: </span><strong>{getToString(pg.role)}</strong>
                          <span className='badge rounded-pill text-bg-primary ms-2'>{pg.phase && ProjectPhase.niceToString(pg.phase)}</span>
                          <span className='mx-5' >•</span>
                          <span className='text-secondary'>{items} {MilestoneEntity.nicePluralName()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem' }}>
                    <div><small>{MyProgramsMessage.Progress.niceToString()}: {progress}</small></div>
                    <div className='mt-1'>
                      <ProgressBar min={0} max={1} now={pg.progress} variant={'success'} style={{ height: 8 }}>{ }</ProgressBar>
                    </div>
                  </div>
                </div>
              </Accordion.Header>
              <Accordion.Body>
                <div className='d-flex justify-content-between align-items-center mb-2'>
                  <div>
                    <FontAwesomeIcon icon="flag-checkered" color='var(--bs-primary)' /> 
                    <strong className='ms-2'>{MilestoneEntity.nicePluralName()}</strong>
                    <span style={{ fontSize: '1rem' }}> ({programMilestones.length})</span>
                  </div>
                </div>
                {programMilestones.length > 0 && (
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
                        {programMilestones.map(m => {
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
                              }}>{MyProgramsMessage.ViewDetail.niceToString()}</LinkButton>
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
