import * as React from 'react'
import { EntityStrip, TypeContext, AutoLine, EntityTable } from '@framework/Lines';
import { PlanningGroupEntity, ProjectClassificationItemEntity } from '../Meros.Project';
import HtmlEditorLine from '../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';

export default function ProjectClassificationItem(p: { ctx: TypeContext<ProjectClassificationItemEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(b => b.number)} />
        </div>
        <div className="col-sm-10">
          <AutoLine ctx={ctx.subCtx(b => b.title)} />
        </div>
      </div>

      <HtmlEditorLine ctx={ctx.subCtx(b => b.description)} />

      <EntityTable ctx={ctx.subCtx(a => a.answers)} columns={[
        {
          property: a => a.score,
          headerHtmlAttributes: { style: { width: '10%' }}
        },
        {
          property: a => a.title
        }
      ]}
      />
    </div>
  );
}
