import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { BusinessCaseEntity } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { useAPI, useVersion } from '../../../../Framework/Signum/React/Hooks';
import { toLite } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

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
      <button className='btn btn-sm btn-outline-secondary mt-2' onClick={async e => {
        e.preventDefault();
        Navigator.view(businessCase).then(() => updateVersion());
      }}><FontAwesomeIcon icon='edit' className='me-1'></FontAwesomeIcon>{BusinessCaseEntity.niceName()}</button>
    </div>
  );
}

