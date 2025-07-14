import React from "react";
import { AutoLine, EntityLine, EntityTable, FontAwesomeIcon, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioApprovalEntity, ProjectInitiationRequestEntity, ProjectInitiationRequestLiteModel, ProjectInitiationRequestOperation, ProjectInitiationRequestState } from "../Meros.Portfolio";
import { EntityOperationContext, Operations } from "../../../Framework/Signum/React/Operations";
import { getOperationInfo } from "@framework/Reflection";
import { OperationButton } from "../../../Framework/Signum/React/Operations/EntityOperations";
import { useForceUpdate } from "../../../Framework/Signum/React/Hooks";
import { toLite } from "@framework/Signum.Entities";
import { ProjectType } from "../../Meros.Project/Meros.Project";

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
          template: dctx => <EntityLine ctx={dctx.subCtx(a => a.project)} onChange={forceUpdate} findOptions={{
            queryName: ProjectInitiationRequestEntity,
            filterOptions: [
              { token: ProjectInitiationRequestEntity.token(a => a.state), value: ProjectInitiationRequestState.value('EvaluationFinished'), frozen: true },
              { token: ProjectInitiationRequestEntity.token(a => a.type), operation: 'DistinctTo', value: ProjectType.value('ProjectInsideProgram'), frozen: true },
            ]
          }} />
        },
        {
          property: d => d.project,
          header: ProjectInitiationRequestEntity.nicePropertyName(r => r.totalScore),
          template: dctx => <span>{dctx.value.project?.model ? (dctx.value.project.model as ProjectInitiationRequestLiteModel).totalScore : undefined}</span>
        },
        {
          property: d => d.portfolio,
          template: dctx => <EntityLine ctx={dctx.subCtx(d => d.portfolio)} onChange={forceUpdate} />
        },
        {
          property: d => d.project,
          header: '',
          template: dctx => {
            
            const approveBtn = getOperationInfo(ProjectInitiationRequestOperation.Approve, ProjectInitiationRequestEntity);            
            const declineBtn = getOperationInfo(ProjectInitiationRequestOperation.Decline, ProjectInitiationRequestEntity);
            const suspendBtn = getOperationInfo(ProjectInitiationRequestOperation.Suspend, ProjectInitiationRequestEntity);
            const state = dctx.value.project?.model ? (dctx.value.project.model as ProjectInitiationRequestLiteModel).state : undefined;
            return <div style={{ width: 300, display: 'flex', alignItems: 'center' }} >
              <button className='btn btn-sm btn-success'
                disabled={dctx.value.portfolio == null || state != 'EvaluationFinished'}
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.project, approveBtn.key, dctx.value.portfolio).then(res => {
                    dctx.value.project = toLite(res.entity);
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              ><FontAwesomeIcon icon='check' className='me-1' />{approveBtn.niceName}</button>
              <button className='btn btn-sm btn-warning mx-2'
                disabled={state != 'EvaluationFinished'}
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.project, suspendBtn.key).then(res => {
                    dctx.value.project = toLite(res.entity);
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              ><FontAwesomeIcon icon='pause-circle' className='me-1' />{suspendBtn.niceName}</button>
              <button className='btn btn-sm btn-danger'
                disabled={state != 'EvaluationFinished'}
                onClick={e => {
                  e.preventDefault();
                  Operations.API.executeLite(dctx.value.project, declineBtn.key).then(res => {
                    dctx.value.project = toLite(res.entity);
                    Operations.notifySuccess();
                    forceUpdate();
                  });
                }}
              ><FontAwesomeIcon icon='times' className='me-1' />{declineBtn.niceName}</button>
            </div>
          }
        }
      ]} />
    </div>
  );
}
