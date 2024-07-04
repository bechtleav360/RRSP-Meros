import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { SprintEntity, SprintDayEntity } from '../Meros.Planning.Sprint';
import { SearchControl } from '../../../../Framework/Signum/React/Search';

export default function SprintDay(p: { ctx: TypeContext<SprintDayEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.sprint)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-6">
          <EntityStrip ctx={ctx.subCtx(s => s.tasks)} vertical/>
        </div>
      </div>
    </div>
  );
}

