import * as React from 'react'
import { TypeContext, EntityDetail, EntityLine, AutoLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import { ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { ProjectRiskEntity, ProjectRiskMixin, RiskManagementEmbedded } from '../Meros.Risk';

export default function ProjectRiskSettings(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;

  return (
    <EntityDetail ctx={ctx.subCtx(ProjectRiskMixin).subCtx(p => p.riskManagement)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()}
      getComponent={rctx => {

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
            {!ctx.value.isNew && <div className='mt-2'><SearchControl
              ctx={ctx}
              create={false}
              findOptions={{
                queryName: ProjectRiskEntity,
                filterOptions: [
                  {
                    groupOperation: 'Or',
                    filters: [
                      {
                        token: ProjectRiskEntity.token(a => a.project.entity).expression("Parents").any(),
                        value: ctx.value,
                        pinned: { label: ProjectMessage.ShowChildren.niceToString(), active: 'Checkbox_Unchecked', row: 0, column: 0 }
                      },
                      { token: ProjectRiskEntity.token(a => a.project), value: ctx.value },
                    ]
                    
                  },
                ],
              }}
            /></div>}
          </div>
        );

      }}
    />
  );
}
