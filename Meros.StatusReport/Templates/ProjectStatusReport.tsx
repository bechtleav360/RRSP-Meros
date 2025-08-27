import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProtocolAccess } from '../../Meros.Project/Meros.Project';
import { StatusReportEntity, StatusReportTemplateEntity } from '../Meros.StatusReport';
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import { toLite } from '../../../Framework/Signum/React/Signum.Entities';
import { Navigator } from '../../../Framework/Signum/React/Navigator';


export default function ProjectStatusReport(p: { ctx: TypeContext<ProjectEntity>, protocolAccess: ProtocolAccess }): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{StatusReportEntity.nicePluralName()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={p.protocolAccess == "Write"}
      findOptions={{ queryName: StatusReportEntity, filterOptions: [{ token: StatusReportEntity.token(a => a.owner), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
      onCreate={() => Constructor.construct(StatusReportEntity, { owner: toLite(ctx.value) }).then(sr => sr && Navigator.view(sr))}
    />
  </fieldset>
  );
}
