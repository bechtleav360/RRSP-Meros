import * as React from 'react'
import { CommentEntity, NewProjectModel } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, Binding, EntityStrip, EntityDetail } from '@framework/Lines'
import { OrderPositionEntity } from '../../Billing/Agile360.Billing';

export default function Comment(p: { ctx: TypeContext<NewProjectModel> }) {

  var ctx = p.ctx;
  return (
    <div>
      <ValueLine ctx={ctx.subCtx(b => b.projectName)} />
      <EntityLine ctx={ctx.subCtx(b => b.projectManager)} />
      <ValueLine ctx={ctx.subCtx(b => b.projectPrefix)} />
      <EntityStrip ctx={ctx.subCtx(b => b.members)} />
      <EntityDetail ctx={ctx.subCtx(a => a.createNewBoard)} avoidFieldSet />
      <EntityDetail ctx={ctx.subCtx(a => a.iSO9001Settings)} avoidFieldSet />
      {OrderPositionEntity.tryTypeInfo() && <EntityDetail ctx={ctx.subCtx(b => b.createNewOrderPositions)} avoidFieldSet />}
    </div>
  );
}
