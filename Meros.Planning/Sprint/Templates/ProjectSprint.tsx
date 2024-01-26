import * as React from 'react'
import { TypeContext, EntityDetail, AutoLine, EntityLine } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '@framework/Search'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { getMixin } from '@framework/Signum.Entities';
import { EntityOperationContext } from '@framework/Operations';
import { OperationButton } from '@framework/Operations/EntityOperations';
import { ProjectSprintMixin, SprintConfigurationEmbedded, SprintEntity } from '../Meros.Planning.Sprint';
import { useInDB } from '../../../../Framework/Signum/React/Finder';

export default function ProjectSprint(p: { ctx: TypeContext<ProjectEntity> }) {
  var ctx = p.ctx;
  var sprintCount = useInDB(ctx.value, ProjectEntity.token(p => p.entity).expression<SprintEntity[]>("Sprints").count(), [p.ctx.value]);

  return (
    <div>
      <EntityDetail ctx={ctx.subCtx(ProjectSprintMixin).subCtx(p => p.sprintSetting)} avoidFieldSet readOnly={sprintCount ? true : undefined}
        getComponent={(ectx: TypeContext<SprintConfigurationEmbedded>) => <div className="row">
          <div className="col-sm-4">
            <AutoLine ctx={ectx.subCtx(i => i.duration)} />
            <AutoLine ctx={ectx.subCtx(i => i.startDate)} />
          </div>
        </div>}
      />
    </div>
  );
}
