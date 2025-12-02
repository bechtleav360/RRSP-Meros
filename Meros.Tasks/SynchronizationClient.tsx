import * as React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { ajaxPost, ajaxGet, ServiceError } from '@framework/Services';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationSettings, EntityOperationGroup } from '@framework/Operations'
import {
  BoardEntity, TaskEntity, ColumnEntity, LabelEntity, NotificationType, AttachmentType, TaskOperation,
  TaskRelationshipType, LabelTypeEntity, TaskMessage, BoardOperation, ColumnOperation, SyncIntegrationEmbedded,
  LabelOperation, TaskState, CommentEntity, SynchronizationEntity, AttachmentEntity, TaskAlert, AttachmentAlert,
  CommentAlert, LabelState, BoardState, TaskPriority, DueDateState, DynamicTaskScriptEntity, DynamicTaskScriptEval,
  LabelLiteModel, DomainTaskMixin, ProjectWorkingOperation,
  DomainRoleTaskMixin,
  DomainSynchronizationMixin,
} from './Meros.Tasks'
import { ImportComponent } from '@framework/ImportComponent'
import { Lite, Entity, toLite, getToString, SearchMessage, EntityPack, registerToString, getMixin, liteKey } from '@framework/Signum.Entities';
import { FilePathEmbedded } from '@extensions/Signum.Files/Signum.Files';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { QuickLink, QuickLinkClient, QuickLinkContext, QuickLinkLink, QuickLinkGroup } from '@framework/QuickLinkClient';
import SelectorModal from '@framework/SelectorModal';
import MessageModal from '@framework/Modals/MessageModal';
import { symbolNiceName } from '@framework/Reflection';
import { QueryString } from '@framework/QueryString';
import { ITaskOperation } from '@extensions/Signum.Scheduler/Signum.Scheduler';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FindOptionsAutocompleteConfig } from '@framework/Lines';
import { FindOptions, SearchValue } from '@framework/Search';
import { Color } from '@framework/Basics/Color';
import { TaskHtmlViewer } from './Templates/TaskHtmlEditor';
import * as Widgets from '@framework/Frames/Widgets';
import WorkingNotificationConfigWidget from './Templates/WorkingNotificationConfigWidget';
import { findIconDefinition } from '@fortawesome/fontawesome-svg-core';
import { ProjectClient, SyncTypeIcon } from '../Meros.Project/ProjectClient'
import { AccessTokenEntity, IDomainEntity, ProjectEntity } from '../Meros.Project/Meros.Project';
import { ProgressModal } from './Templates/ProgressModal';
import { classes } from '@framework/Globals';
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { DomainRoleOptions } from '../Meros.Project/ProjectClient'

export namespace SynchronizationClient {


  export function start(options: { routes: RouteObject[] }): void {


    ProjectClient.Options.HasSyncIntegration = (prj: ProjectEntity) => getMixin(prj, DomainSynchronizationMixin).syncIntegration != null;

    Navigator.addSettings(new EntitySettings(SynchronizationEntity, t => import('./Templates/Synchronization')));

    QuickLinkClient.registerQuickLink(TaskEntity, new QuickLinkLink("AzureDevOpsWorkItem", () => "Azure DevOps WorkItem", ctx =>
      Finder.inDB(ctx.lite, TaskEntity.token(a => a.entity.domain.entity).cast(ProjectEntity).mixin(DomainSynchronizationMixin).append(p => p.syncIntegration))
        .then(si => si!.url + "/" + si!.projectName + "/_workitems/edit/" + getToString(ctx.lite)?.between("-", " - ")),
      {
        isVisible: ctx => Finder.inDB(ctx.lite, TaskEntity.token(a => a.entity.domain.entity).cast(ProjectEntity).mixin(DomainSynchronizationMixin).append(p => p.syncIntegration)).then(si => si?.synchronizationType == 'TFS'),
        icon: "square-up-right",
        group: null,
        iconColor: "rgba(0, 120, 212, 1)",
        color: "primary",
        openInAnotherTab: true
      }));

    Operations.addSettings(new EntityOperationSettings(ProjectWorkingOperation.Sync, {
      isVisible: eoc => false,
      onClick: eoc =>
        API.getSyncState(eoc.entity.id!).then(state => {
          if (state) {
            return MessageModal.show({ title: "Already running", message: "Looks like Sync is already running in the background. Open progressbar?", buttons: "yes_no" })
              .then(a => {
                if (a != "yes")
                  return;

                return ProgressModal.show(toLite(eoc.entity))
                  .then(() => Finder.getResultTableTyped({
                    queryName: SynchronizationEntity,
                    filterOptions: [{ token: SynchronizationEntity.token(a => a.project), value: eoc.entity }],
                    orderOptions: [{ token: SynchronizationEntity.token(a => a.id), orderType: "Descending" }],
                    pagination: { mode: "Firsts", elementsPerPage: 1 }
                  }, { sync: SynchronizationEntity.token(a => a.entity) }))
                  .then(rt => rt.length == 0 ? undefined : Navigator.toEntityPack(rt.first().sync!)
                    .then(pack => {
                      if (eoc.onConstructFromSuccess) {
                        return eoc.onConstructFromSuccess(pack as EntityPack<SynchronizationEntity>);
                      }
                      else {
                        Operations.notifySuccess();
                        return Navigator.createNavigateOrTab(pack as EntityPack<SynchronizationEntity>, eoc.event!);
                      }
                    }));
              });
          }
          else {

            var closeRef = React.createRef<{ close: () => void }>();
            var progressPromise = ProgressModal.show(toLite(eoc.entity), closeRef);

            return Operations.API.constructFromLite(toLite(eoc.entity), eoc.operationInfo.key)
              .then(pack => {
                closeRef.current!.close();
                return progressPromise.then(() => {

                  if (eoc.onConstructFromSuccess) {
                    return eoc.onConstructFromSuccess(pack);
                  }
                  else {
                    Operations.notifySuccess();
                    return Navigator.createNavigateOrTab(pack, eoc.event!);
                  }
                })

              })
              .catch(e => {
                closeRef.current!.close();
                return progressPromise.then(() => {
                  if (e instanceof ServiceError && e.httpError.exceptionType.contains("OperationCanceledException")) {
                    return;
                  }
                  throw e;
                });
              });
          }
        })
    }));
  }

  export module API {
    export function getSyncState(projectId: string | number): Promise<SyncState | null> {
      return ajaxGet({ url: `/api/syncState?` + QueryString.stringify({ projectId }) });
    }

  }
}

export interface SyncState {
  lastAction: string | null;
  taskCount: number;
  taskPos: number;
}
