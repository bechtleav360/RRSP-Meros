import * as React from 'react'
import { TypeContext, EntityDetail, EntityLine, AutoLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import { ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { RiskEntity, ProjectRiskMixin, RiskManagementEmbedded } from '../Meros.Risk';

export default function RiskSettings(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;

  return (
    <EntityDetail ctx={ctx.subCtx(ProjectRiskMixin).subCtx(p => p.riskManagement)} avoidFieldSet onChange={() => ctx.frame?.frameComponent.forceUpdate()}
      getComponent={rctx => {
        return (
          <div style={{ overflowX: 'hidden' }}>
            <div className="row">
              <div className="col-sm-6">
                <AutoLine ctx={rctx.subCtx(a => a.riskManager)} />
                <AutoLine ctx={rctx.subCtx(a => a.overallValue)} />
              </div>
              <div className="col-sm-6">
                <AutoLine ctx={rctx.subCtx(a => a.riskCategoryTable)} mandatory />
                <AutoLine ctx={rctx.subCtx(a => a.chanceCategoryTable)} mandatory />
              </div>
            </div>            
          </div>
        );
      }}
    />
  );
}
