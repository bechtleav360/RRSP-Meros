import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines';
import { ProjectArtifactGroupEntity } from '../Meros.Project';

export default function ProjectArtifactGroup(p: { ctx: TypeContext<ProjectArtifactGroupEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(b => b.name)} />
    </div>
  );
}
