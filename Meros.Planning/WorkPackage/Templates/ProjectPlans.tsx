import React, { version } from "react";
import { AutoLine, EntityCombo, EntityLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchControl, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { Navigator } from "@framework/Navigator";
import { EventEntity, ProjectPlanEntity, ProjectPlanMixin, WorkPackageMessage } from "../Meros.Planning.WorkPackage";
import { PlanningRoleEntity } from "../../Base/Meros.Planning.Base";
import { getMixin, liteKey, toLite } from "@framework/Signum.Entities";
import { useForceUpdate, useVersion } from "../../../../Framework/Signum/React/Hooks";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import * as AppContext from "@framework/AppContext"
import { MilestoneEntity } from "../../../Meros.Protocol/Meros.Protocol";

export function ProjectPlans(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 6 });

  const [version, updateVersion] = useVersion();

  return (
    <div>
      {ctx.value.type != 'Program' && <div>

        <div className="col-sm-4">
          <EntityCombo ctx={ctx.subCtx(ProjectPlanMixin).subCtx(m => m.defaultPlan)} deps={[version]} findOptions={{
            queryName: ProjectPlanEntity,
            filterOptions: [{ token: ProjectPlanEntity.token(p => p.project), value: ctx.value, frozen: true }]
          }} />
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
          onSearch={(fo, dataChange) => dataChange && updateVersion()}
        />
      </div>}
      {ctx.value.type == 'Program' && <button className='btn btn-sm btn-outline-secondary mt-2' onClick={e => {
        e.preventDefault();
        AppContext.pushOrOpenInTab(`/planOverview/${liteKey(toLite(ctx.value))}`, e);
      }}><FontAwesomeIcon icon='chart-gantt' className='me-1'></FontAwesomeIcon>
        {WorkPackageMessage.PlanOverview.niceToString()}
      </button>}

      <div className="row">
        <div className="col-sm-6">
          {EventEntity.tryTypeInfo() != null && <div className='mt-5'>
            <h5>{EventEntity.nicePluralName()}</h5>
            <SearchControl
              findOptions={{
                queryName: EventEntity,
                filterOptions: [
                  { token: EventEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />
          </div>}
        </div>
        <div className="col-sm-6">
          {MilestoneEntity.tryTypeInfo() != null && <div className='mt-5'>
            <h5>{MilestoneEntity.nicePluralName()}</h5>
            <SearchControl
              findOptions={{
                queryName: MilestoneEntity,
                filterOptions: [
                  { token: MilestoneEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />
          </div>}
        </div>
      </div>

    </div>
  );
}


