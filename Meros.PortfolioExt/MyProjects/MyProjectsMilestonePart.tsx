import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useAPI, useVersion } from '@framework/Hooks'
import { MilestoneEntity } from '../../Meros.Protocol/Meros.Protocol'
import { Entity, JavascriptMessage, Lite, liteKey, getToString } from '@framework/Signum.Entities'
import { DateTime } from 'luxon'
import { Table } from 'react-bootstrap'
import { toNumberFormat } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import MessageModal from '@framework/Modals/MessageModal'
import * as AppContext from "@framework/AppContext"
import { ProjectClient } from '../../Meros.Project/ProjectClient'
import { CustomPartProps } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient'
import { DomainLabels } from '../DomainLabel/Templates/DomainLabel'
import { ProtocolClient } from '../../Meros.Protocol/ProtocolClient'
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton'
import { MyProgramsMessage } from '../MyPrograms/Meros.PortfolioExt.MyPrograms'
import { MyPortfoliosMessage } from '../MyPortfolios/Meros.PortfolioExt.MyPortfolios'
import { MyProjectsMessage } from './Meros.PortfolioExt.MyProjects'
import { IDomainEntity, DomainLevel } from '../../Meros.Project/Meros.Project'
import { DashboardEntity } from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'

export default function MyMilestonesPart(p: CustomPartProps<Entity>): React.JSX.Element | string {
  const [version, updateVersion] = useVersion();

  Navigator.useEntityChanged(MilestoneEntity, () => updateVersion(), []);

  const milestones = useAPI(() => ProtocolClient.API.getMilestonesInfo(), [version]);

  if (milestones === undefined)
    return JavascriptMessage.loading.niceToString();

  // Group milestones by level, then by domain - using reduce to create proper grouped structure
  const projectMilestones: { [key: string]: ProtocolClient.MilestoneInfo[] } = {};
  const programMilestones: { [key: string]: ProtocolClient.MilestoneInfo[] } = {};
  const portfolioMilestones: { [key: string]: ProtocolClient.MilestoneInfo[] } = {};

  milestones.forEach(m => {
    const key = liteKey(m.lite);
    if (m.level === 'Project') {
      if (!projectMilestones[key]) projectMilestones[key] = [];
      projectMilestones[key].push(m);
    } else if (m.level === 'Program') {
      if (!programMilestones[key]) programMilestones[key] = [];
      programMilestones[key].push(m);
    } else if (m.level === 'Portfolio') {
      if (!portfolioMilestones[key]) portfolioMilestones[key] = [];
      portfolioMilestones[key].push(m);
    }
  });

  const renderDomainSection = (
    title: string,
    icon: any,
    groupedMilestones: { [key: string]: ProtocolClient.MilestoneInfo[] },
  ) => {
    const domainKeys = Object.keys(groupedMilestones);
    if (domainKeys.length === 0) return null;

    return (
      <div className='mb-4'>
        <h2 className='mb-3'>{title}</h2>
        {domainKeys.map(domainKey => {
          const domainMilestoneList: ProtocolClient.MilestoneInfo[] = [...groupedMilestones[domainKey]].sort((a, b) => {
            if (a.order !== b.order) return a.order - b.order;
            return a.name.localeCompare(b.name);
          });
          const firstMilestone = domainMilestoneList[0];
          const milestoneCount = domainMilestoneList.length;

          return (
            <div key={domainKey} className='mb-3 p-3'>
              <div className='d-flex align-items-center justify-content-between'>
                <div className='d-flex align-items-center'>
                  <div className='me-3' style={{
                    width: 50,
                    height: 50,
                    backgroundColor: 'var(--bs-success-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '4px'
                  }}>
                    <FontAwesomeIcon icon={icon} />
                  </div>
                  <div>
                    <div className='mt-1'>
                      <span style={{ fontSize: '0.9rem', color: 'var(--bs-secondary)' }}>
                        {milestoneCount} {MilestoneEntity.nicePluralName()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Milestones Table */}
              <div className='mt-3' style={{ maxHeight: '400px', overflowY: 'auto' }}>
                <Table striped bordered hover size="sm" style={{ tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, backgroundColor: 'var(--bs-table-bg)', zIndex: 1 }}>
                    <tr>
                      <th style={{ width: '20%' }}>{MilestoneEntity.nicePropertyName(m => m.name)}</th>
                      <th style={{ width: '30%' }}>{MilestoneEntity.nicePropertyName(m => m.description)}</th>
                      <th style={{ width: '15%' }}>{MilestoneEntity.nicePropertyName(m => m.targetDate)}</th>
                      <th style={{ width: '15%' }}>{MilestoneEntity.nicePropertyName(m => m.progress)}</th>
                      <th style={{ width: '20%' }}>{MilestoneEntity.nicePropertyName(m => m.domain)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {domainMilestoneList.map((m: ProtocolClient.MilestoneInfo, idx: number) => {
                      //const milestoneLite: Lite<MilestoneEntity> = { EntityType: MilestoneEntity.typeName, id: m.milestoneId };
                      const strippedDescription = ProjectClient.stripHtml(m.description || '');
                      const truncatedDescription = strippedDescription.length > 50 
                        ? strippedDescription.substring(0, 50) + '...' 
                        : strippedDescription;

                      return (
                        <tr key={idx}>
                          <td style={{ width: '20%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <LinkButton title={m.name} onClick={() => Navigator.view(m.milestone)}>
                              {m.name}
                            </LinkButton>
                          </td>
                          <td style={{ width: '30%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={strippedDescription}>
                            {truncatedDescription}
                          </td>
                          <td style={{ width: '15%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {m.targetDate && DateTime.fromISO(m.targetDate).toFormat('dd/MM/yyyy')}
                          </td>
                          <td style={{ width: '15%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {toNumberFormat("P2").format(m.progress)}
                          </td>
                          <td style={{ width: '20%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <LinkButton title={getToString(m.lite)} onClick={() => Navigator.view(m.lite)}>
                              {getToString(m.lite)}
                            </LinkButton>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div>
      <div className='d-flex justify-content-end'>
        <button
          type="button" 
          className='btn btn-sm btn-outline-secondary' 
          onClick={e => {
            e.preventDefault();
            ProtocolClient.API.exportMilestonesToExcel();
          }}
          disabled={milestones.length === 0}
        >
          <FontAwesomeIcon icon="file-excel" className='me-2' />
          {MyProjectsMessage.ExportToExcel.niceToString()}
        </button>
      </div>

      <div className="pd-4">
        {renderDomainSection(MyProjectsMessage.ProjectMilestones.niceToString(), 'leaf', projectMilestones)}
        {renderDomainSection(MyProjectsMessage.ProgramMilestones.niceToString(), 'tree', programMilestones)}
        {renderDomainSection(MyProjectsMessage.PortfolioMilestones.niceToString(), 'trees', portfolioMilestones)}

        {milestones.length === 0 && (
          <div className='text-center text-muted mt-5'>
            <FontAwesomeIcon icon="flag-checkered" size="3x" className='mb-3' />
            <p>{MyProjectsMessage.NoMilestonesFound.niceToString()}</p>
          </div>
        )}
      </div>
    </div>
  );
}
