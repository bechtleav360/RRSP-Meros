import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, ValueLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { getAccessToken, getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { AbsenceModel, AbsenceTimeMessage } from '../Meros.Planning';
import { ProjectMessage } from '../../Meros.Project/Meros.Project';
import { FileLine } from '@extensions/Signum.Files/Files';
import { API } from '../PlanningClient';


export default function Absence(p: { ctx: TypeContext<AbsenceModel> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({labelColumns:4});

  const emailRecipients = useAPI(() => API.getAbsenceEmailRecipients(), []); 

  useAPI(() => {
    if (getMsalAccount() == null) {
      ctx.value.accessToken = null!;
      return Promise.resolve(null);
    }
    return getAccessToken()
      .then(at => {
        ctx.value.accessToken = at;
        forceUpdate();
      })
  }, [ctx.value]);

  if (emailRecipients == undefined)
    return null;

  return (
    <div>
      {ctx.value.accessToken === null ? <div className="text-danger">{ProjectMessage.CurrentUserHasNotAnyAzureId.niceToString()}</div> :
        <>
          <fieldset>
            <legend>{AbsenceTimeMessage.DefaultEmailRecipients.niceToString()}</legend>
            {emailRecipients.map((a, i) => <div key={i}>{a}</div>)}
          </fieldset>
          <div className="row">
            <div className="col-sm-6">
              <EntityStrip ctx={ctx.subCtx(a => a.principals)} />
            </div>
            <div className="col-sm-6">
              <FileLine ctx={ctx.subCtx(a => a.attachment)} />
            </div>
          </div>
          <ValueLine ctx={ctx.subCtx(a => a.additionalNote)} labelColumns={2} helpText={AbsenceTimeMessage.InNormalCasesDontWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription.niceToString()} />
        </>}
    </div>
  );
}
