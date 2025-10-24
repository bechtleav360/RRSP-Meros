import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityCombo, EntityList, EntityDetail, EntityStrip, EntityRepeater, EntityTable, FormGroup } from '@framework/Lines'
import { SearchControl, SearchValue, FilterOperation, OrderType, PaginationMode } from '@framework/Search'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities';
import { ProjectClient } from '../ProjectClient';
import { useAPIWithReload, useDocumentEvent } from '@framework/Hooks';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Finder } from '@framework/Finder';
import { getTypeInfo } from '@framework/Reflection';
import { classes } from '@framework/Globals';
import { IDomainEntity, NotificationConfigEntity, NotificationConfigMessage, ProjectEntity } from '../Meros.Project';

export default function NotificationConfigWidget(p: { lite: Lite<ProjectEntity> }): React.JSX.Element {

  const [result, reload] = useAPIWithReload(() => ProjectClient.API.notificationConfig(p.lite), [], { avoidReset: true });

  useDocumentEvent("refresh-notify-config", () => reload(), []);

  function handleOnClick() {
    ProjectClient.API.changeNotificationConfig(p.lite)
      .then(() => reload());
  }

  return <NotificationConfigIcon lite={p.lite} result={result} onClick={handleOnClick} />
}

export function NotificationConfigIcon(p: { lite: Lite<IDomainEntity>, result: ProjectClient.NotificationResult | undefined, onClick: () => void, style?: React.CSSProperties }): React.JSX.Element {

  const res = p.result;
  if (res == null)
    return (
      <div title={JavascriptMessage.loading.niceToString()} >
        <FontAwesomeIcon aria-hidden={true} icon="circle-notch" spin />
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
      <FontAwesomeIcon aria-hidden={true} icon={res.receiveNotifications ? "bell" : "bell-slash"} />
    </div>
  );
}


