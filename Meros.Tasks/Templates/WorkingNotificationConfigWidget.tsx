import * as React from 'react'
import { ColumnEntity, TaskEntity } from '../Meros.Tasks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities';
import { TasksClient } from '../TasksClient';
import { useAPIWithReload, useDocumentEvent } from '@framework/Hooks';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getTypeInfo } from '@framework/Reflection';
import { classes } from '@framework/Globals';
import { NotificationConfigEntity, NotificationConfigMessage } from '../../Meros.Project/Meros.Project';

export default function WorkingNotificationConfigWidget(p: { lite: Lite<TaskEntity | ColumnEntity> }): React.JSX.Element {

  const [result, reload] = useAPIWithReload(() => TasksClient.API.workingNotificationConfig(p.lite), [], { avoidReset: true });

  useDocumentEvent("refresh-notify-config", () => reload(), []);

  function handleOnClick() {
    TasksClient.API.changeWorkingNotificationConfig(p.lite)
      .then(() => reload());
  }

  return <WorkingNotificationConfigIcon lite={p.lite} result={result} onClick={handleOnClick} />
}

export function WorkingNotificationConfigIcon(p: { lite: Lite<TaskEntity | ColumnEntity>, result: TasksClient.WorkingNotificationResult | undefined, onClick: () => void, style?: React.CSSProperties }): React.JSX.Element {

  const res = p.result;
  if (res == null)
    return (
      <div title={JavascriptMessage.loading.niceToString()} >
        <FontAwesomeIcon aria-hidden={true} icon="circle-notch" spin />
      </div>
    );

  return (
    <button
      type="button"
      className={classes("sf-pointer", res.overriden ? undefined : "not-overriden")}
      onClick={p.onClick}
      title={
        getTypeInfo(p.lite.EntityType).niceName + " " +
        NotificationConfigEntity.nicePropertyName(a => a.receiveNotifications) + ": " +
        (res.receiveNotifications
          ? NotificationConfigMessage.Activated.niceToString()
          : NotificationConfigMessage.Deactivated.niceToString()) +
        (res.overriden ? ` (${NotificationConfigMessage.Overriden.niceToString()})` : "")
      }
      style={{ color: "gray", background: "none", border: "none", ...p.style }}>
      <FontAwesomeIcon aria-hidden={true} icon={res.receiveNotifications ? "bell" : "bell-slash"} />
    </button>
  );
}


