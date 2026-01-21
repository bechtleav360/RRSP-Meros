import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { AccessLevel, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { StatusReportEntity, StatusReportTemplateEntity } from '../Meros.StatusReport';
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import { toLite } from '../../../Framework/Signum/React/Signum.Entities';
import { Navigator } from '../../../Framework/Signum/React/Navigator';
import * as Reflection from '@framework/Reflection';

export default function ProjectStatusReport(p: { ctx: TypeContext<ProjectEntity>}): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{StatusReportEntity.nicePluralName()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create={Reflection.typeAllowedInDomain(StatusReportEntity, toLite(ctx.value))}
      findOptions={{ queryName: StatusReportEntity, filterOptions: [{ token: StatusReportEntity.token(a => a.domain), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
      onCreate={() => Constructor.construct(StatusReportEntity, { domain: toLite(ctx.value) }).then(sr => sr && Navigator.view(sr))}
    />
  </fieldset>
  );
}
