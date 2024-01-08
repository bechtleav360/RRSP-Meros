import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProtocolAccess } from '../../Meros.Project/Meros.Project';
import { ProjectRASCIMatrixEntity } from '../Meros.Planning';


export default function ProjectProjectRasciMatrix(p: { ctx: TypeContext<ProjectEntity>}) {
  var ctx = p.ctx;

  return (<>
    <h3>{ProjectRASCIMatrixEntity.nicePluralName()}</h3>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} 
      findOptions={{ queryName: ProjectRASCIMatrixEntity, filterOptions: [{ token: ProjectRASCIMatrixEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
  </>
  );
}
