import * as React from 'react'
import { WorkLogEntity, WorkLogMessage } from '../Meros.WorkLogs';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { AuthClient } from '../../../Framework/Extensions/Signum.Authorization/AuthClient';
import { DateTime } from 'luxon'
import { JavascriptMessage } from '@framework/Signum.Entities';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { QueryTokenString } from '@framework/Reflection';

export default function WorkLogWarning() : React.JSX.Element | null {

  React.useEffect(() => {
    Finder.getQueryValue(
      WorkLogEntity, [
      { token: WorkLogEntity.token(wl => wl.user), value: AuthClient.currentUser() },
        { token: WorkLogEntity.token(wl => wl.date), operation: 'GreaterThanOrEqual', value: DateTime.now().minus({ 'week': 1 }) },
        { token: WorkLogEntity.token(wl => wl.date), operation: 'LessThan', value: DateTime.now() },
    ], QueryTokenString.count.token).then(c => {

      if (c == null || c == 0) {
        return MessageModal.show({
          style: 'warning',
          size: 'md',
          title: WorkLogMessage.MissingWorkLogs.niceToString(),
          message: < div > {WorkLogMessage.YouHaveNotRecordedAnyWorkingHoursFor7DaysPleaseCatchUp.niceToString()}</div>,
          buttons: 'ok'
        });
      }
    });
  }, []);
  return null;
}
