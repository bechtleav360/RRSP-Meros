import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { BusinessCaseEntity, BusinessCaseMessage, ProjectCharterEntity, ProjectCharterMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import Markdown from 'react-markdown';
import { useAPI, useVersion } from '../../../../Framework/Signum/React/Hooks';
import { toLite } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

export default function ProjectProjectCharter(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element | null {
  const ctx = p.ctx.subCtx({ labelColumns: 4 });
  const [version, updateVersion] = useVersion();

  const projectCharter = useAPI(() => Finder.fetchEntities({
    queryName: ProjectCharterEntity,
    filterOptions: [{ token: ProjectCharterEntity.token(bc => bc.entity.project), value: ctx.value }]
  }).then(list => {
    return list.firstOrNull() ?? ProjectCharterEntity.New({ project: toLite(ctx.value) });
  }), [version]);

  if (projectCharter === undefined)
    return null;

  return (
    <div>
      <div>
        <label><strong>{ProjectCharterMessage.Summary.niceToString()}</strong></label>
        <div className='form-control form-control-sm' style={{ overflow: 'auto', maxHeight: 350 }}><Markdown>{projectCharter.projectSummary}</Markdown></div>
      </div>
      <button className='btn btn-sm btn-outline-secondary mt-2' onClick={async e => {
        e.preventDefault();
        Navigator.view(projectCharter).then(() => updateVersion());
      }}><FontAwesomeIcon icon='edit' className='me-1'></FontAwesomeIcon>{ProjectCharterEntity.niceName()}</button>
    </div>
  );
}

