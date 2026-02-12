import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityCombo, CheckboxLine } from '@framework/Lines'
import { EntityLink, SearchValueLine } from '@framework/Search'
import { useForceUpdate } from '@framework/Hooks';
import { Color } from '@framework/Basics/Color';
import { Lite, getToString, is, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { DomainLabelEntity } from '../Meros.PortfolioExt.DomainLabel';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';

export default function DomainLabel(p: { ctx: TypeContext<DomainLabelEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(t => t.color, { labelColumns: 4 })} />
        </div>
      </div>
    </div>
  );
}

export function DomainLabels(p: { domain: Lite<IDomainEntity> }): React.JSX.Element {
  const labels = Finder.useInDB<Lite<DomainLabelEntity>[]>(p.domain, ProjectEntity.token(p => p.entity).expression("DomainLabels").separatedByComma(), [p.domain]);
  
  return (
    <span>
      {labels && labels.map(l => <small key={l.id} className='mx-1'>{Navigator.renderLite(l)}</small>)}
    </span>
  );
}
