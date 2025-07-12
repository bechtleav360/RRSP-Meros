import React from "react";
import { AutoLine, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioApprovalEntity, ProjectInitiationRequestEntity, ProjectInitiationRequestOperation, ProjectInitiationRequestState } from "../Meros.Portfolio";
import { EntityOperationContext, Operations } from "../../../Framework/Signum/React/Operations";
import { getOperationInfo } from "@framework/Reflection";
import { OperationButton } from "../../../Framework/Signum/React/Operations/EntityOperations";
import { useForceUpdate } from "../../../Framework/Signum/React/Hooks";

export default function PortfolioApproval(p: { ctx: TypeContext<PortfolioApprovalEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.participants)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.date)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.state)} readOnly />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
      <EntityTable ctx={ctx.subCtx(a => a.projects)} columns={[
        {
          property: d => d.project,
          template: dctx => <EntityLine ctx={dctx.subCtx(a => a.project)} findOptions={{
            queryName: ProjectInitiationRequestEntity,
            filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.state), value: ProjectInitiationRequestState.value('EvaluationFinished'), frozen: true }]
          }} />
        },
        {
          property: d => d.portfolio
        },
        {
          property: d => d.project,
          header: '',
          template: dctx => {
            
            var approveBtn = getOperationInfo(ProjectInitiationRequestOperation.Approve, ProjectInitiationRequestEntity);            
            var declineBtn = getOperationInfo(ProjectInitiationRequestOperation.Decline, ProjectInitiationRequestEntity);
            var suspendBtn = getOperationInfo(ProjectInitiationRequestOperation.Suspend, ProjectInitiationRequestEntity);
            return <div>
              <button className='btn btn-sm btn-success'
                disabled={dctx.value.portfolio == null}
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.project, approveBtn.key, dctx.value.portfolio).then(res => {
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              >{approveBtn.niceName}</button>
              <button className='btn btn-sm btn-secondary mx-2'
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.project, suspendBtn.key).then(res => {
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              >{suspendBtn.niceName}</button>
              <button className='btn btn-sm btn-danger'
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.project, declineBtn.key).then(res => {
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              >{declineBtn.niceName}</button>
            </div>
          }
        }
      ]} />
    </div>
  );
}
