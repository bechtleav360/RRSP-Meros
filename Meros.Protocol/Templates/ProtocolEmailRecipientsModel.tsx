import * as React from 'react'
import { TypeContext, ValueLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { API } from '../ProtocolClient';
import { getAccessToken, getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { ProtocolEmailRecipientsModel, ProtocolMessage } from '../Meros.Protocol';
import { ProjectMessage } from '../../Meros.Project/Meros.Project';


export default function ProtocolEmailRecipients(p: { ctx: TypeContext<ProtocolEmailRecipientsModel> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;

  useAPI(() => {
    if (getMsalAccount() == null) {
      ctx.value.accessToken = null!;
      return Promise.resolve(null);
    }
    return getAccessToken()
      .then(at => API.getMeetingProtocolEmailRecipients(ctx.value.protocol).then(model => {
        if (model != null) {
          ctx.value.participants = model.participants;
          ctx.value.stakeholders = model.stakeholders;
          ctx.value.accessToken = at;
          forceUpdate();
        }
      })
      )
  }, [ctx.value]);

  return (
    <div>
      {ctx.value.accessToken === null ? <div className="text-danger">{ProjectMessage.CurrentUserHasNotAnyAzureId.niceToString()}</div> :

        (ctx.value.participants.length == 0 && ctx.value.stakeholders.length == 0) ? <div>{ProtocolMessage.ThereIsNotAnyParticipantsOrStakeholdersForThisProtocol.niceToString()} </div> :
          <div>
            <ValueLine ctx={ctx.subCtx(m => m.emailTemplateType)} />
            <p>{ProtocolMessage.PleaseSelectTheEmailRecipientsFromParticipantsAndStakeholdersLists.niceToString()}</p>
            {ctx.value.participants.length > 0 &&
              <div>
                <button className="btn btn-sm btn-outline-primary" onClick={() => {
                  ctx.value.participants.forEach(s => s.element.selected = true);
                  forceUpdate();
                }
                }>{ProjectMessage.SelectAll.niceToString()}</button>
                <button className="btn btn-sm ms-2 btn-outline-primary" onClick={() => {
                  ctx.value.participants.forEach(s => s.element.selected = false);
                  forceUpdate();
                }
                }>{ProjectMessage.UnSelectAll.niceToString()}</button>
                <fieldset>
                  <legend>{ProtocolMessage.Participants.niceToString()}</legend>

                  {ctx.value.participants.map((r, i) => <div className="form-check" key={i}>
                    <input className="form-check-input" type="checkbox" checked={r.element.selected} onChange={() => {
                      r.element.selected = !r.element.selected;

                      forceUpdate();
                    }} />
                    <label className="form-check-label">{r.element.name}</label>
                  </div>)}
                </fieldset>
              </div>}
            {ctx.value.stakeholders.length > 0 &&
              <div>
                <button className="btn btn-sm btn-outline-primary" onClick={() => {
                  ctx.value.stakeholders.forEach(s => s.element.selected = true);
                  forceUpdate();
                }
                }>{ProjectMessage.SelectAll.niceToString()}</button>
                <button className="btn btn-sm ms-2 btn-outline-primary" onClick={() => {
                  ctx.value.stakeholders.forEach(s => s.element.selected = false);
                  forceUpdate();
                }
                }>{ProjectMessage.UnSelectAll.niceToString()}</button>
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
