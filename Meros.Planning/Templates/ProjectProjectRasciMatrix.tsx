import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { Constructor } from '@framework/Constructor'
import { Navigator } from '@framework/Navigator'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProtocolAccess } from '../../Meros.Project/Meros.Project';
import { ProjectRASCIMatrixEntity } from '../Meros.Planning';
import { toLite } from '@framework/Signum.Entities';


export default function ProjectProjectRasciMatrix(p: { ctx: TypeContext<ProjectEntity>}): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{ProjectRASCIMatrixEntity.nicePluralName()}</legend>
    <SearchValueLine create='ifNull' ctx={ctx} valueToken={ProjectEntity.token(a => a.entity).expression<ProjectRASCIMatrixEntity>("RASCIMatrix")} deps={[ctx.frame?.refreshCount]}
      onCreate={() => Constructor.construct(ProjectRASCIMatrixEntity, {project: toLite(ctx.value)}).then(entity => entity && Navigator.view(entity))}
        onExplored={() => ctx.frame?.frameComponent.forceUpdate()} />    
  </fieldset>);
}
