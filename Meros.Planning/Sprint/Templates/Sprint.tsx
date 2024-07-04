import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { SprintEntity, SprintDayEntity } from '../Meros.Planning.Sprint';
import { SearchControl } from '../../../../Framework/Signum/React/Search';

export default function Sprint(p: { ctx: TypeContext<SprintEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.number)} readOnly />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.startDate)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.endDate)} />
        </div>
      </div>
      {!ctx.value.isNew && <SearchControl findOptions={{
        queryName: SprintDayEntity,
        filterOptions: [{ token: SprintDayEntity.token(sd => sd.sprint), value: ctx.value, frozen: true }]
      }} />}
    </div>
  );
}

