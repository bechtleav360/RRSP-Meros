import * as React from 'react'
import { EntityStrip, TypeContext, AutoLine, EntityTable, EntityRepeater, EntityCheckboxList, EnumCheckboxList } from '@framework/Lines';
import { PlanningGroupEntity, ProjectArtifactEntity, ProjectClassificationItemEntity } from '../Meros.Project';
import HtmlEditorLine from '../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';

export default function ProjectArtifact(p: { ctx: TypeContext<ProjectArtifactEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(b => b.artifactGroup)} />
        </div>
        <div className="col-sm-8">
          <AutoLine ctx={ctx.subCtx(b => b.artifact)} />
        </div>
      </div>
      <EnumCheckboxList ctx={ctx.subCtx(a => a.classificationTypes)} />
    </div>
  );
}
