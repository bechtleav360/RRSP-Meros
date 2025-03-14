import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchControl, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { Navigator } from "@framework/Navigator";
import { ProjectPlanEntity } from "../Meros.Planning.WorkPackage";
import { PlanningRoleEntity } from "../../Base/Meros.Planning.Base";

export function ProjectPlans(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 6 })
  return (
    <div className="">
      <div className="col-sm-3">
        {/*<OperationButton className='btn-sm' eoc={EntityOperationContext.fromTypeContext(ctx, ProjectWorkPackageOperation.SyncWorkPackages)}*/}
        {/*  onOperationClick={eoc => {*/}
        {/*    eoc.onExecuteSuccess = (pack => {*/}
        {/*      Operations.notifySuccess();*/}
        {/*      ctx.frame?.frameComponent.forceUpdate();*/}
        {/*      return Promise.resolve();*/}
        {/*    });*/}
        {/*    eoc.click();*/}
        {/*    return Promise.resolve();*/}
        {/*  }} />*/}
        {Navigator.isViewable(PlanningRoleEntity) && <SearchValueLine ctx={ctx}
          findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
        />}
      </div>
      <h5 className='mt-2'>{ProjectPlanEntity.nicePluralName()}</h5>
      <SearchControl
        findOptions={{
          queryName: ProjectPlanEntity,
          filterOptions: [{ token: ProjectPlanEntity.token(pp => pp.project), value: p.ctx.value }]
        }}
      />
    </div>

  );
}


