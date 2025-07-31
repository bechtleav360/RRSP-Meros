import * as React from 'react'
import { TypeContext, AutoLine, ColorLine } from '@framework/Lines'
import { PlanBaselineEntity, PlanLevelColorConfigEntity } from '../Meros.Planning.WorkPackage';

export default function PlanLevelColorConfig(p: { ctx: TypeContext<PlanLevelColorConfigEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div className='col-sm-6'>
      <AutoLine ctx={ctx.subCtx(s => s.level)} readOnly />
      <ColorLine ctx={ctx.subCtx(s => s.colorHex)} />
    </div>
  );
}
