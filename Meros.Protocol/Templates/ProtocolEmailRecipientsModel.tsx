import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { ProtocolClient } from '../ProtocolClient';
import { AzureADClient } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { ProtocolEmailRecipientsModel, ProtocolMessage } from '../Meros.Protocol';
import { ProjectMessage } from '../../Meros.Project/Meros.Project';
import AutoLineModal from '@framework/AutoLineModal';
import HtmlEditor from '@extensions/Signum.HtmlEditor/HtmlEditor';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { KeyNames } from '../../../Framework/Signum/React/Components';
import { getDefaultKeyBinding } from 'draft-js';

export default function ProtocolEmailRecipients(p: { ctx: TypeContext<ProtocolEmailRecipientsModel> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;

  useAPI(() => {
    if (AzureADClient.getMsalAccount() == null) {
      ctx.value.accessToken = null!;
      return Promise.resolve(null);
    }
    return AzureADClient.getAccessToken()
      .then(at => ProtocolClient.API.getMeetingProtocolEmailRecipients(ctx.value.protocol).then(model => {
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
            <AutoLine ctx={ctx.subCtx(m => m.emailTemplateType)} labelColumns={4} onChange={forceUpdate} helpText={ctx.value.emailTemplateType && <button className='btn btn-sm btn-primary mt-1' onClick={async () => {              
                var text = ctx.value.text ?? await ProtocolClient.API.getProtocolEmailBody(ProtocolEmailRecipientsModel.New({protocol : ctx.value.protocol, emailTemplateType : ctx.value.emailTemplateType}));
                if(text) {
                  ctx.value.text = text;
                  await AutoLineModal.show({
                    type: { name: "string" },
                    customComponent: props => <HtmlEditorLine
                      ctx={ctx.subCtx(c => c.text)}
                      keyBindingFn={e => {
                        if (e.key == KeyNames.enter) {
                            e.stopPropagation();
                        }
                        return getDefaultKeyBinding(e);
                      }}

                      htmlAttributes={{ style: { width: "100%" } }} />,
                    modalSize: "md",
                    title: ProtocolMessage.EmailText.niceToString(),
                  });                
                }}}>{ProtocolMessage.EditEmailText.niceToString()}</button>} />            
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
