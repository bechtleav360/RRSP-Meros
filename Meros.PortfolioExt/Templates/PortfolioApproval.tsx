import React from "react";
import { AutoLine, EntityLine, EntityTable, FontAwesomeIcon, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioApprovalEntity, InitiationRequestEntity, ProjectInitiationRequestLiteModel, InitiationRequestOperation, ProjectInitiationRequestState, InitiationRequestType } from "../Meros.PortfolioExt";
import { EntityOperationContext, Operations } from "../../../Framework/Signum/React/Operations";
import { getOperationInfo } from "@framework/Reflection";
import { OperationButton } from "../../../Framework/Signum/React/Operations/EntityOperations";
import { useForceUpdate } from "../../../Framework/Signum/React/Hooks";
import { toLite } from "@framework/Signum.Entities";
import { PortfolioExtClient } from "../PortfolioExtClient";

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
      <EntityTable ctx={ctx.subCtx(a => a.initiationRequests)} columns={[
        {
          property: d => d.initiationRequest,
          template: dctx => <EntityLine ctx={dctx.subCtx(a => a.initiationRequest)} createOnFind={false} create={false} onChange={forceUpdate} findOptions={{
            queryName: InitiationRequestEntity,
            filterOptions: [
              { token: InitiationRequestEntity.token(a => a.state), value: ProjectInitiationRequestState.value('EvaluationFinished'), frozen: true },
              { token: InitiationRequestEntity.token(a => a.type), operation: 'DistinctTo', value: InitiationRequestType.value('ProjectInsideProgram'), frozen: true },
            ]
          }} />
        },
        {
          property: d => d.initiationRequest,
          header: InitiationRequestEntity.nicePropertyName(r => r.totalScore),
          template: dctx => <span>{dctx.value.initiationRequest?.model ? (dctx.value.initiationRequest.model as ProjectInitiationRequestLiteModel).totalScore : undefined}</span>
        },
        {
          property: d => d.portfolio,
          template: dctx => <EntityLine ctx={dctx.subCtx(d => d.portfolio)} onChange={forceUpdate} mandatory={'warning'} />
        },
        {
          property: d => d.initiationRequest,
          header: '',
          template: dctx => {
            if (ctx.value.isNew) 
              return <div style={{ width: 300, display: 'flex', alignItems: 'center' }} />;

            const approveBtn = getOperationInfo(InitiationRequestOperation.Approve, InitiationRequestEntity);            
            const declineBtn = getOperationInfo(InitiationRequestOperation.Decline, InitiationRequestEntity);
            const suspendBtn = getOperationInfo(InitiationRequestOperation.Suspend, InitiationRequestEntity);
            const state = dctx.value.initiationRequest?.model ? (dctx.value.initiationRequest.model as ProjectInitiationRequestLiteModel).state : undefined;
            return <div style={{ width: 300, display: 'flex', alignItems: 'center' }} >
              <button className='btn btn-sm btn-success'
                disabled={dctx.value.portfolio == null || state != 'EvaluationFinished'}
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.initiationRequest, approveBtn.key, dctx.value.portfolio).then(res => {
                    dctx.value.initiationRequest = toLite(res.entity);
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              ><FontAwesomeIcon aria-hidden={true} icon='check' className='me-1' />{approveBtn.niceName}</button>
              <button className='btn btn-sm btn-warning mx-2'
                disabled={state != 'EvaluationFinished'}
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.initiationRequest, suspendBtn.key).then(res => {
                    dctx.value.initiationRequest = toLite(res.entity);
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              ><FontAwesomeIcon aria-hidden={true} icon='pause-circle' className='me-1' />{suspendBtn.niceName}</button>
              <button className='btn btn-sm btn-danger'
                disabled={state != 'EvaluationFinished'}
                onClick={async e => {
                  e.preventDefault();
                  const reason = await PortfolioExtClient.askDeclineReason();
                  if (reason)
                    Operations.API.executeLite(dctx.value.initiationRequest, declineBtn.key, reason).then(res => {
                      dctx.value.initiationRequest = toLite(res.entity);
                      Operations.notifySuccess();
                      forceUpdate();
                    });
                }}
              ><FontAwesomeIcon aria-hidden={true} icon='times' className='me-1' />{declineBtn.niceName}</button>
            </div>
          }
        }
      ]} />
    </div>
  );
}
