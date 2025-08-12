import * as React from 'react'
import { WorkLogMessage } from '../Meros.WorkLogs';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { WorkLogsClient } from '../WorkLogsClient';

export default function WorkLogWarning(): React.JSX.Element | null {

  React.useEffect(() => {
    WorkLogsClient.API.showNoWorkLogWarning().then(displayWarning => {
      if (displayWarning) {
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
