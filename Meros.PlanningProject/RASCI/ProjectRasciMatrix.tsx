import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { Constructor } from '@framework/Constructor'
import { Navigator } from '@framework/Navigator'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { toLite } from '@framework/Signum.Entities';
import { RASCIMatrixEntity } from './Meros.PlanningProject.RASCI'


export default function ProjectRasciMatrix(p: { ctx: TypeContext<ProjectEntity>}): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{RASCIMatrixEntity.nicePluralName()}</legend>
    <SearchValueLine create='ifNull' ctx={ctx} valueToken={ProjectEntity.token(a => a.entity).expression<RASCIMatrixEntity>("RASCIMatrix")} deps={[ctx.frame?.refreshCount]}
      onCreate={() => Constructor.construct(RASCIMatrixEntity, { domain: toLite(ctx.value) }).then(entity => entity && Navigator.view(entity))}
        onExplored={() => ctx.frame?.frameComponent.forceUpdate()} />    
  </fieldset>);
}
