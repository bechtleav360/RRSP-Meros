import * as React from 'react'
import { EntityLine, TypeContext, AutoLine, TextBoxLine, TextAreaLine } from '@framework/Lines'
import { EventEntity } from '../Meros.PlanningProject.WorkPackage';

export default function Event(p: { ctx: TypeContext<EventEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(r => r.project)} readOnly />
          <TextBoxLine ctx={ctx.subCtx(r => r.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(r => r.date)} />
          <AutoLine ctx={ctx.subCtx(r => r.color)} />
        </div>
      </div>
      <TextAreaLine ctx={ctx.subCtx(r => r.description)} labelColumns={2} />
    </div>
  );
}

