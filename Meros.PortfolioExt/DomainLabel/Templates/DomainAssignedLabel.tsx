import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityCombo, CheckboxLine } from '@framework/Lines'
import { EntityLink, SearchValueLine } from '@framework/Search'
import { useForceUpdate } from '@framework/Hooks';
import { Color } from '@framework/Basics/Color';
import { Lite, getToString, is, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { DomainAssignedLabelEntity, DomainLabelEntity } from '../Meros.PortfolioExt.DomainLabel';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';

export default function DomainAssignedLabel(p: { ctx: TypeContext<DomainAssignedLabelEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const labels = Finder.useFetchEntities({
    queryName: DomainAssignedLabelEntity,
    filterOptions: [{ token: DomainAssignedLabelEntity.token(l => l.domain), value: ctx.value.domain }]
  }, [ctx.value.domain]);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(l => l.domain)} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(l => l.label)} findOptions={{
            queryName: DomainLabelEntity,
            filterOptions: [{ token: DomainLabelEntity.token(l => l.entity), operation: 'IsNotIn', value: labels?.map(l => l.label), frozen: true }]
          }} />
        </div>
      </div>
    </div>
  );
}
