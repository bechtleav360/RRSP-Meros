import * as React from 'react'
import { TypeContext, EntityDetail, EntityLine, ValueLine } from '@framework/Lines'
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
                <EntityLine ctx={rctx.subCtx(a => a.riskManager)} />
                <ValueLine ctx={rctx.subCtx(a => a.projectOverallValue)} />
              </div>
              <div className="col-sm-6">
                <EntityLine ctx={rctx.subCtx(a => a.riskCategoryTable)} mandatory />
                <EntityLine ctx={rctx.subCtx(a => a.chanceCategoryTable)} mandatory />
              </div>
            </div>
            <SearchControl
              ctx={ctx}
              create={false}
              findOptions={{
                queryName: ProjectRiskEntity,
                filterOptions: [
                  { token: ProjectRiskEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />
          </div>
        );

      }}
    />
  );
}
