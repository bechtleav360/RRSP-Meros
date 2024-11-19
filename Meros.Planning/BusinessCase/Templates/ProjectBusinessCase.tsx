import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { BusinessCaseEntity, BusinessCaseMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';
import { PlanningGroupEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import Markdown from 'react-markdown';
import { useAPI, useForceUpdate, useVersion } from '../../../../Framework/Signum/React/Hooks';
import { ProjectGoalEntity } from '../../PSC/Meros.Planning.PSC';
import { toLite, Lite, newMListElement } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import BusinessCase from './BusinessCase';
import Label from '../../../Meros.Tasks/Templates/Label';

export default function ProjectBusinessCase(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element | null {
  const ctx = p.ctx.subCtx({ labelColumns: 4 });


  const [version, updateVersion] = useVersion();

  const businessCase = useAPI(() => Finder.fetchEntities({
    queryName: BusinessCaseEntity,
    filterOptions: [{ token: BusinessCaseEntity.token(bc => bc.entity.project), value: ctx.value }]
  }).then(list => {
    return list.firstOrNull() ?? BusinessCaseEntity.New({ project: toLite(ctx.value) });
  }), [version]);

  if (businessCase === undefined)
    return null;

  return (
    <div>
      <div>
        <label><strong>{BusinessCaseMessage.Summary.niceToString()}</strong></label>
        <div className='form-control form-control-sm'><Markdown>{businessCase.projectSummary?.etc(300)}</Markdown></div>
      </div>
      <button className='btn btn-sm btn-outline-secondary mt-2' onClick={async e => {
        e.preventDefault();
        Navigator.view(businessCase).then(() => updateVersion());
      }}><FontAwesomeIcon icon='edit' className='me-1'></FontAwesomeIcon>{BusinessCaseEntity.niceName()}</button>
    </div>
  );
}

