import * as React from 'react'
import { EntityStrip, TypeContext, AutoLine, EntityTable, EntityRepeater } from '@framework/Lines';
import { PlanningGroupEntity, ProjectClassificationItemEntity } from '../Meros.Project';
import HtmlEditorLine from '../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';

export default function ProjectClassificationItem(p: { ctx: TypeContext<ProjectClassificationItemEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-1">
          <AutoLine ctx={ctx.subCtx(b => b.number)} />
        </div>
        <div className="col-sm-11">
          <AutoLine ctx={ctx.subCtx(b => b.title)} />
        </div>
      </div>

      <HtmlEditorLine ctx={ctx.subCtx(b => b.description)} />

      <EntityRepeater ctx={ctx.subCtx(a => a.answers)} getComponent={actx => <div>
        <div className="row">
          <div className="col-sm-1">
            <AutoLine ctx={actx.subCtx(a => a.score)} />
          </div>
          <div className="col-sm-11">
            <AutoLine ctx={actx.subCtx(a => a.title)} />
          </div>
        </div>
        <HtmlEditorLine ctx={actx.subCtx(a => a.description)} />
      </div>}
      />
    </div>
  );
}
