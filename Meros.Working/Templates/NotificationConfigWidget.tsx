import * as React from 'react'
import { BoardEntity, ColumnEntity, NotificationConfigEntity, NotificationConfigMessage, ProjectEntity, TaskEntity } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode } from '@framework/Search'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities';
import * as WorkingClient from '../WorkingClient';
import { useAPIWithReload, useDocumentEvent } from '@framework/Hooks';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getTypeNiceName } from '@framework/Finder';
import { getTypeInfo } from '@framework/Reflection';
import { classes } from '@framework/Globals';

export default function NotificationConfigWidget(p: { lite: Lite<TaskEntity | ProjectEntity | ColumnEntity> }) {

  const [result, reload] = useAPIWithReload(() => WorkingClient.API.notificatioConfig(p.lite), [], { avoidReset: true });

  useDocumentEvent("refresh-notify-config", () => reload(), []);

  function handleOnClick() {
    WorkingClient.API.changeNotificatioConfig(p.lite)
      .then(() => reload());
  }

  return <NotificationConfigIcon lite={p.lite} result={result} onClick={handleOnClick} />
}

export function NotificationConfigIcon(p: { lite: Lite<TaskEntity | ProjectEntity | ColumnEntity>, result: WorkingClient.NotificationResult | undefined, onClick: () => void, style?: React.CSSProperties }) {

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
        (res.overriden && !ProjectEntity.isLite(p.lite) ? ` (${NotificationConfigMessage.Overriden.niceToString()})` : "")}

      style={{ color: "gray" /*res.receiveNotifications ? "#F5B041": "gray"*/, ...p.style }}
    >
      <FontAwesomeIcon icon={res.receiveNotifications ? ["far", "bell"] : ["far", "bell-slash"]} />
    </div>
  );
}


