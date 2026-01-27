import * as React from 'react'
import { EntityLine, TypeContext, AutoLine, TextBoxLine } from '@framework/Lines'
import { MilestoneEntity } from '../Meros.Protocol';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';

export default function Milestone(p: { ctx: TypeContext<MilestoneEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctx2 = p.ctx.subCtx({ labelColumns: 2 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(m => m.domain)} readOnly />
          <TextBoxLine ctx={ctx.subCtx(m => m.name)} /> 
          <AutoLine ctx={ctx.subCtx(m => m.progress)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(m => m.targetDate)} />
        </div>
      </div>
      <span >
        <HtmlEditorLine
          ctx={ctx2.subCtx(t => t.description)}
          small
          toolbarButtons={() => null}
        />
      </span>
    </div>
  );
}
