import * as React from 'react'
import { TypeContext, EntityDetail, EntityLine, AutoLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { ProjectRiskEntity, ProjectRiskMixin, RiskManagementEmbedded } from '../Meros.Risk';

export default function ProjectRiskSettings(p: { ctx: TypeContext<ProjectEntity> }) {
  var ctx = p.ctx;

  return (
    <EntityDetail ctx={ctx.subCtx(ProjectRiskMixin).subCtx(p => p.riskManagement)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()}
      getComponent={(rctx: TypeContext<RiskManagementEmbedded>) => {

        return (
          <div>
            <div className="row">
              <div className="col-sm-6">
                <AutoLine ctx={rctx.subCtx(a => a.riskManager)} />
                <AutoLine ctx={rctx.subCtx(a => a.projectOverallValue)} />
              </div>
              <div className="col-sm-6">
                <AutoLine ctx={rctx.subCtx(a => a.riskCategoryTable)} mandatory />
                <AutoLine ctx={rctx.subCtx(a => a.chanceCategoryTable)} mandatory />
              </div>
            </div>
            {!ctx.value.isNew && <SearchControl
              ctx={ctx}
              create={false}
              findOptions={{
                queryName: ProjectRiskEntity,
                filterOptions: [
                  { token: ProjectRiskEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />}
          </div>
        );

      }}
    />
  );
}
