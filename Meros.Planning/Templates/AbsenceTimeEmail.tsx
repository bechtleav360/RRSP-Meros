import * as React from 'react'
import { EntityLine, EntityStrip, TypeContext, AutoLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { Navigator } from '@framework/Navigator';
import { AzureADClient } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { AbsenceTimeEmailModel, AbsenceTimeMessage } from '../Meros.Planning';
import { ProjectMessage, UserProjectMixin } from '../../Meros.Project/Meros.Project';
import { UserWorkLogMixin } from '../../Meros.WorkLogs/Meros.WorkLogs';
import { FileLine } from '@extensions/Signum.Files/Files';
import { PlanningClient } from '../PlanningClient';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { getMixin, getToString } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { DateTime } from 'luxon'


export default function AbsenceTimeEmail(p: { ctx: TypeContext<AbsenceTimeEmailModel> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  var personnelNumber = Finder.useInDB(ctx.value.user, UserEntity.token(u => u.entity).mixin(UserProjectMixin).append(u => u.personnelNumber));

  const emailRecipients = useAPI(() => PlanningClient.API.getAbsenceEmailRecipients(), []); 

  useAPI(() => {
    if (AzureADClient.getMsalAccount() == null) {
      ctx.value.accessToken = null!;
      return Promise.resolve(null);
    }
    return AzureADClient.getAccessToken()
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
          <div className="row">
            <div className="col-sm-6">
              <EntityStrip ctx={ctx.subCtx(a => a.principals)} onChange={forceUpdate} mandatory findOptions={{
                queryName: UserEntity,
                filterOptions: [{ token: UserEntity.token(u => u.entity).mixin(UserProjectMixin).append(u => u.isPrincipal), value: true, frozen: true }]
              }} />
              <EntityStrip ctx={ctx.subCtx(a => a.otherPersons)} onChange={forceUpdate} />
            </div>
            <div className="col-sm-6">
              <FileLine ctx={ctx.subCtx(a => a.attachment)} />
            </div>
          </div>
          <AutoLine ctx={ctx.subCtx(a => a.additionalNote)} labelColumns={2} onChange={forceUpdate}
            helpText={AbsenceTimeMessage.InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription.niceToString()} />
          <div className="alert alert-warning">{AbsenceTimeMessage.ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC.niceToString()}</div>
          <div className="alert alert-secondary my-2">
            <p><strong>To: </strong> {emailRecipients.first()}</p>
            <p><strong>CC: </strong>{`${emailRecipients[1]}, ${ctx.value.principals.map(p => getToString(p.element)).joinComma(', ')}, ${ctx.value.otherPersons.map(p => getToString(p.element)).joinComma(', ')}, ${getToString(ctx.value.user)}`}</p>
            <p><strong>Subject: </strong>{`Krankmeldung ${getToString(ctx.value.user)} PersNr. ${personnelNumber}`}</p>
            <br />
            <p>Guten Tag,</p>
            <p>{`hiermit melde ich mich bis einschließlich ${DateTime.fromISO(ctx.value.endDate).toFormat('dd.MM.y')} krank.`}</p>
            <p>{`Name: \t${getToString(ctx.value.user)}`}</p>
            <p>{`Personalnummer: \t${personnelNumber}`}</p>
            {ctx.value.additionalNote && <p>Bemerkung: {ctx.value.additionalNote}</p>}
            <br />
            <p>Mit freundlichen Grüßen</p>
          </div>
        </>}
    </div>
  );
}
