import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { LicenseEntity } from '../Meros.License';


export default function ProjectLicense(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{LicenseEntity.nicePluralName()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create
      findOptions={{ queryName: LicenseEntity, filterOptions: [{ token: LicenseEntity.token(a => a.entity.products).any().append(p => p.projects).any(), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
  </fieldset>
  );
}
