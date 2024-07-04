import * as React from 'react'
import { AutoLine, EntityLine, TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search';
import { DelimitationLineEntity, DelimitationMessage } from '../Meros.WorkLogs.Documents';
import { WorkLogEntity } from '../../Meros.WorkLogs';


export default function DelimitationLine(p: { ctx: TypeContext<DelimitationLineEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(w => w.delimitationDocument)} readOnly/>
      <EntityLine ctx={ctx.subCtx(w => w.user)} readOnly/>
      <EntityLine ctx={ctx.subCtx(w => w.orderPosition)} readOnly />
      <AutoLine ctx={ctx.subCtx(w => w.sumHours)} readOnly />
      {!ctx.value.isNew &&
        <SearchValueLine ctx={ctx} label={DelimitationMessage.RealTimeSumHours.niceToString()}
          valueToken={WorkLogEntity.token(a => a.entity.duration).sum()}
          findOptions={{
            queryName: WorkLogEntity,
            includeDefaultFilters: false,
            filterOptions: [{ token: WorkLogEntity.token(a => a.entity).expression("DelimitationLine"), value: ctx.value }]
          }} />
      }
    </div>
  );
}

