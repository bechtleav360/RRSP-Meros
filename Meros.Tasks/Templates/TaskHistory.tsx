import * as React from 'react'
import { TaskEntity, NotificationType, TaskTransitionEntity } from '../Meros.Tasks'
import { TypeContext } from '@framework/Lines'
import { EntityLink } from '@framework/Search'
import { useForceUpdate } from '@framework/Hooks';
import { TasksClient } from '../TasksClient';
import { liteKey, getToString } from '@framework/Signum.Entities';
import { DateTime } from 'luxon'
import * as UserCircle from '@extensions/Signum.Authorization/Templates/UserCircle';
import { FileImage } from '@extensions/Signum.Files/Components/FileImage';
import { ImageModal } from '@extensions/Signum.Files/Components/ImageModal';
import { FileDownloader } from '@extensions/Signum.Files/Components/FileDownloader';
import { TaskHtmlViewer } from './TaskHtmlEditor';
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto';

export default function TaskHistory(p: {
  ctx: TypeContext<TaskEntity>,
  history: TasksClient.HistoryInfoUnion[],
  reload: () => void,
}): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;

  return (
    <div className="history-list">
      {p.history.map((h, i) =>

        <div className="history-item" key={liteKey(h.entity)}>
          <div className="history-item-title d-flex align-items-center">
            <SmallProfilePhoto user={h.user} />&nbsp;
            <strong style={{ color: UserCircle.Options.getUserColor(h.user) }} className="history-user">{getToString(h.user)}</strong>
            <span className="mx-1" title={DateTime.fromISO(h.creationDate).toFormat("DDD tt")}>{DateTime.fromISO(h.creationDate).toRelative()}</span>
            {h.notificationType == "Commented" || h.notificationType == "Attached" ? <EntityLink lite={h.entity} onNavigated={p.reload}>{NotificationType.niceToString(h.notificationType).firstLower()}</EntityLink> :
              h.notificationType == "Modified" || h.notificationType == "Created" ? NotificationType.niceToString(h.notificationType).firstLower() :
                h.notificationType == "Discarded" || h.notificationType == "Done" || h.notificationType == "Unarchived" ? <span className="history-transition warning">{NotificationType.niceToString(h.notificationType).firstLower()}</span> :
                  h.notificationType == "Moved" ? <span>
                    {NotificationType.niceToString(h.notificationType).firstLower()}{" "}
                    {TaskTransitionEntity.nicePropertyName((t) => t.from).firstLower()} <strong className="text-secondary">{getToString(h.from) ?? "?"}</strong> {h.fromPosition == null ? "" : `(${h.fromPosition})`} {" "}
                    {TaskTransitionEntity.nicePropertyName((t) => t.to).firstLower()} <strong className="text-secondary">{getToString(h.to) ?? "?"}</strong> {h.toPosition == null ? "" : `(${h.toPosition})`}
                      </span>
                    : undefined
            }
          </div>
          {h.notificationType == "Commented" &&
            <div className="task-comment" >
              <TaskHtmlViewer text={h.text} />
            </div>
          }
          {h.notificationType == "Attached" &&
            (h.type == "Image" ?
              <p className="m-2">
                <FileImage file={h.file} style={{ maxWidth: "150px", maxHeight: "150px" }} className="sf-pointer pt-2" onClick={e => ImageModal.show(h.file, e)} />
              </p>
              :
            <p className="m-2">
                 <FileDownloader entityOrLite={h.file} />
              </p>
            )}
        </div>

      )}
    </div>
  );
}
