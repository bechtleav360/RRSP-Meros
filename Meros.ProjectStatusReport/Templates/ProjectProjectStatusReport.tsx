import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProtocolAccess } from '../../Meros.Project/Meros.Project';
import { ProjectStatusReportEntity, ProjectStatusReportTemplateEntity } from '../Meros.ProjectStatusReport';


export default function ProjectProjectStatusReport(p: { ctx: TypeContext<ProjectEntity>, protocolAccess: ProtocolAccess }): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{ProjectStatusReportEntity.nicePluralName()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={p.protocolAccess == "Write"}
      findOptions={{ queryName: ProjectStatusReportEntity, filterOptions: [{ token: ProjectStatusReportEntity.token(a => a.project), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
  </fieldset>
  );
}
