import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { ProjectMemberEntity } from '../../../Meros.Project/Meros.Project';
import { ProjectTeamEntity } from '../Meros.Planning.Base';

export default function ProjectTeam(p: { ctx: TypeContext<ProjectTeamEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
          <AutoLine ctx={ctx.subCtx(s => s.color)} />
        </div>
        <div className="col-sm-6">
          <EntityStrip ctx={ctx.subCtx(s => s.members)} vertical findOptions={{
            queryName: ProjectMemberEntity,
            filterOptions: [
              { token: ProjectMemberEntity.token(pm => pm.project), value: ctx.value.project, frozen: true },
              { token: ProjectMemberEntity.token(pm => pm.deleted), value: false, frozen: true },
            ]
          }} />
        </div>
      </div>
    </div>
  );
}

