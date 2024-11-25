import * as React from 'react'
import { TypeContext, EntityStrip, EntityDetail, AutoLine } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { getMixin } from '@framework/Signum.Entities';
import { ProjectStakeholderMixin, StakeholderEntity, StakeholderStrategyEmbedded } from '../Meros.Stakeholder';
import { Finder } from '@framework/Finder'

export default function ProjectStakeholder(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element | null {
  var ctx = p.ctx;
  var hasStakeholderAccess = Finder.useInDB<boolean>(ctx.value, ProjectEntity.token(p => p.entity).expression("HasStakeholderAccess"));

  if (!hasStakeholderAccess)
    return null;

  return (
    <EntityDetail ctx={ctx.subCtx(ProjectStakeholderMixin).subCtx(p => p.stakeholderStrategies)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()} getComponent={rctx => {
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
              filterOptions:
                [
                  {
                    groupOperation: 'Or',
                    filters: [
                      {
                        token: StakeholderEntity.token(a => a.project.entity).expression("Parents").any(),
                        value: ctx.value,
                        pinned: { label: ProjectMessage.ShowChildren.niceToString(), active: 'Checkbox_Unchecked', row: 0, column: 0 }
                      },
                      { token: StakeholderEntity.token(a => a.project), value: ctx.value },
                    ]

                  },
                ],
            }}
          />}
        </div>
      );

    }}
    />
  );
}
