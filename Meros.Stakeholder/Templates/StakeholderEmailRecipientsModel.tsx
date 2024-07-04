import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { StakeholderEntity, StakeholderMessage } from '../Meros.Stakeholder';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { AzureADClient } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { ProjectMessage, StakeholderEmailRecipientsModel } from '../../Meros.Project/Meros.Project';
import { StakeholderClient } from '../StakeholderClient';


export default function StakeholderEmailRecipients(p: { ctx: TypeContext<StakeholderEmailRecipientsModel> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;

  useAPI(() => {
    if (AzureADClient.getMsalAccount() == null) {
      ctx.value.accessToken = null!;
      return Promise.resolve(null);
    }
    return AzureADClient.getAccessToken()
      .then(at => StakeholderClient.API.getStakeholderEmailRecipients(ctx.value.project).then(model => {
        if (model != null) {
          ctx.value.stakeholders = model.stakeholders;
          ctx.value.accessToken = at;
          forceUpdate();
        }
      }))
  }, [ctx.value]);

  return (
    <div>
      {ctx.value.accessToken === null ? <div className="alert-danger">{ProjectMessage.CurrentUserHasNotAnyAzureId.niceToString()}</div> :

      (ctx.value.stakeholders.length == 0) ? <div>{StakeholderMessage.ThereIsNotAnyStakeholdersForThisProject.niceToString()} </div> :
        <div>
          <p>{StakeholderMessage.PleaseSelectTheEmailRecipientsFromStakeholdersList.niceToString()}</p>
          {ctx.value.stakeholders.length > 0 &&
            <div>
              <button className="btn btn-sm btn-outline-primary" onClick={() => ctx.value.stakeholders.forEach(s => { s.element.selected = true; forceUpdate(); })}>{ProjectMessage.SelectAll.niceToString()}</button>
              <button className="btn btn-sm ms-2 btn-outline-primary" onClick={() => ctx.value.stakeholders.forEach(s => { s.element.selected = false; forceUpdate(); })}>{ProjectMessage.UnSelectAll.niceToString()}</button>
                <fieldset>
                  <legend>{ProjectMessage.Stakeholders.niceToString()}</legend>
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
