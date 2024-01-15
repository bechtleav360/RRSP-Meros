import * as React from 'react'
import { TypeContext, EntityStrip, EntityDetail, AutoLine } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { getMixin } from '@framework/Signum.Entities';
import { ProjectStakeholderMixin, StakeholderEntity, StakeholderStrategyEmbedded } from '../Meros.Stakeholder';
import * as Finder from '@framework/Finder'

export default function ProjectStakeholder(p: { ctx: TypeContext<ProjectEntity> }) {
  var ctx = p.ctx;
  var hasStakeholderAccess = Finder.useInDB<boolean>(ctx.value, ProjectEntity.token(p => p.entity).expression("HasStakeholderAccess"));
      
  if(!hasStakeholderAccess)
    return null;

  return (
    <EntityDetail ctx={ctx.subCtx(ProjectStakeholderMixin).subCtx(p => p.stakeholderStrategies)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()} getComponent={(rctx: TypeContext<StakeholderStrategyEmbedded>) => {
      return (
        <div>
          <AutoLine ctx={rctx.subCtx(a => a.observed)} />
          <AutoLine ctx={rctx.subCtx(a => a.satisfied)} />
          <AutoLine ctx={rctx.subCtx(a => a.informed)} />
          <AutoLine ctx={rctx.subCtx(a => a.closelyManaged)} />

          {!ctx.value.isNew && <SearchControl
            create={false}
            findOptions={{
              queryName: StakeholderEntity,
              filterOptions: [
                { token: StakeholderEntity.token(a => a.project), value: ctx.value },
              ],
            }}
          />}
        </div>
      );

    }}
    />
  );
}
