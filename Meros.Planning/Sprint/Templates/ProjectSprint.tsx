import * as React from 'react'
import { TypeContext, EntityDetail, AutoLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { ProjectSprintMixin, ProjectTeamEntity, SprintConfigurationEmbedded, SprintEntity } from '../Meros.Planning.Sprint';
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
          <div className="col-sm-8">
            {!ctx.value.isNew && <fieldset className="my-0 pt-0">
              <legend className='mt-0 pt-0 pb-2'>{ProjectTeamEntity.nicePluralName()}</legend>
              <SearchControl findOptions={{ queryName: ProjectTeamEntity, filterOptions: [{ token: ProjectTeamEntity.token(t => t.project), value: ctx.value, frozen: true }] }} />
            </fieldset>}
          </div>
        </div>}
      />
    </div>
  );
}
