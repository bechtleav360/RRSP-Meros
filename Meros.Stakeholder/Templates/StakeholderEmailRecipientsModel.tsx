import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { ProjectStatusReportMessage, ProtocolEmailRecipientsModel, ProtocolMessage, StakeholderEmailRecipientsModel } from '../Agile360.ProMT';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { API } from '../ProMTClient';
import { getAccessToken, getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/AzureAD/AzureAD';


export default function StakeholderEmailRecipients(p: { ctx: TypeContext<StakeholderEmailRecipientsModel> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;

  useAPI(() => {
    if (getMsalAccount() == null) {
      ctx.value.accessToken = null!;
      return Promise.resolve(null);
    }
    return getAccessToken()
      .then(at => API.getStakeholderEmailRecipients(ctx.value.project).then(model => {
        if (model != null) {
          ctx.value.stakeholders = model.stakeholders;
          ctx.value.accessToken = at;
          forceUpdate();
        }
      }))
  }, [ctx.value]);

  return (
    <div>
      {ctx.value.accessToken === null ? <div className="alert-danger">{ProtocolMessage.CurrentUserHasNotAnyAzureId.niceToString()}</div> :

      (ctx.value.stakeholders.length == 0) ? <div>{ProjectStatusReportMessage.ThereIsNotAnyStakeholdersForThisProject.niceToString()} </div> :
        <div>
          <p>{ProjectStatusReportMessage.PleaseSelectTheEmailRecipientsFromStakeholdersList.niceToString()}</p>
          {ctx.value.stakeholders.length > 0 &&
            <div>
              <button className="btn btn-sm btn-outline-primary" onClick={() => ctx.value.stakeholders.forEach(s => { s.element.selected = true; forceUpdate(); })}>{ProtocolMessage.SelectAll.niceToString()}</button>
              <button className="btn btn-sm ms-2 btn-outline-primary" onClick={() => ctx.value.stakeholders.forEach(s => { s.element.selected = false; forceUpdate(); })}>{ProtocolMessage.UnSelectAll.niceToString()}</button>
              <fieldset>
                <legend>{ProtocolMessage.Stakeholders.niceToString()}</legend>
                {ctx.value.stakeholders.map((r, i) => <div className="form-check" key={i}>
                  <input className="form-check-input" type="checkbox" checked={r.element.selected} onChange={() => {
                    r.element.selected = !r.element.selected;
                    forceUpdate();
                  }} />
                  <label className="form-check-label">{r.element.name}</label>
                </div>)}
              </fieldset>
            </div>}
        </div>}
    </div>
  );
}
