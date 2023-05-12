import * as React from 'react'
import { ColumnEntity, TaskEntity } from '../Meros.Working'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities';
import * as WorkingClient from '../WorkingClient';
import { useAPIWithReload, useDocumentEvent } from '@framework/Hooks';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getTypeInfo } from '@framework/Reflection';
import { classes } from '@framework/Globals';
import { NotificationConfigEntity, NotificationConfigMessage } from '../../Meros.Project/Meros.Project';

export default function WorkingNotificationConfigWidget(p: { lite: Lite<TaskEntity | ColumnEntity> }) {

  const [result, reload] = useAPIWithReload(() => WorkingClient.API.workingNotificationConfig(p.lite), [], { avoidReset: true });

  useDocumentEvent("refresh-notify-config", () => reload(), []);

  function handleOnClick() {
    WorkingClient.API.changeWorkingNotificationConfig(p.lite)
      .then(() => reload());
  }

  return <WorkingNotificationConfigIcon lite={p.lite} result={result} onClick={handleOnClick} />
}

export function WorkingNotificationConfigIcon(p: { lite: Lite<TaskEntity | ColumnEntity>, result: WorkingClient.WorkingNotificationResult | undefined, onClick: () => void, style?: React.CSSProperties }) {

  const res = p.result;
  if (res == null)
    return (
      <div title={JavascriptMessage.loading.niceToString()} >
        <FontAwesomeIcon icon="circle-notch" spin />
      </div>
    );

  return (
    <div
      className={classes("sf-pointer", res.overriden ? undefined : "not-overriden")} onClick={p.onClick}
      title={getTypeInfo(p.lite.EntityType).niceName + " " + NotificationConfigEntity.nicePropertyName(a => a.receiveNotifications) + ": " +
        (res.receiveNotifications ? NotificationConfigMessage.Activated.niceToString() : NotificationConfigMessage.Deactivated.niceToString()) +
        (res.overriden && ` (${NotificationConfigMessage.Overriden.niceToString()})`)}

      style={{ color: "gray" /*res.receiveNotifications ? "#F5B041": "gray"*/, ...p.style }}
    >
      <FontAwesomeIcon icon={res.receiveNotifications ? ["far", "bell"] : ["far", "bell-slash"]} />
    </div>
  );
}


