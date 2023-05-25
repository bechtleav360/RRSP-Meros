import * as React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { ajaxPost, ajaxGet, ValidationError, ServiceError } from '@framework/Services';
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as Constructor from '@framework/Constructor'
import { AlternativeOperationSetting, EntityOperationContext, EntityOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import { Lite, Entity, toLite, getToString, SearchMessage, newMListElement, EntityPack, is } from '@framework/Signum.Entities';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient';
import * as QuickLinks from '@framework/QuickLinks';
import SelectorModal from '@framework/SelectorModal';
import MessageModal from '@framework/Modals/MessageModal';
import { newLite, PropertyRoute, symbolNiceName } from '@framework/Reflection';
import ErrorModal from '@framework/Modals/ErrorModal';
import { QueryString } from '@framework/QueryString';
import { classes, ifError } from '@framework/Globals';
import { ITaskOperation } from '@extensions/Signum.Scheduler/Signum.Scheduler';
import { andClose, andNew } from '@framework/Operations/EntityOperations';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FindOptionsAutocompleteConfig } from '@framework/Lines';
import { EntityLink, FilterOption, FindOptions, SearchControlLoaded } from '@framework/Search';
import { Color } from '@framework/Basics/Color';
import * as Widgets from '@framework/Frames/Widgets';
import { findIconDefinition } from '@fortawesome/fontawesome-svg-core';
import ValueLineModal from '@framework/ValueLineModal';
import { AccessTokenEntity, CompanyEntity, ExternalProjectMemberEntity, ExternalProjectMemberOperation, ProjectAlert, ProjectEntity, ProjectMemberEntity, ProjectMemberOperation, ProjectMessage, ProjectOperation, ProjectPositionEntity, ProjectState } from './Meros.Project';
import NotificationConfigWidget from './Templates/NotificationConfigWidget';
import HtmlViewer from './Templates/HtmlViewer'
import { EntitySettings } from '@framework/Navigator';
import { CustomerEntity } from './Customers/Meros.Project.Customers';
import * as CustomersClient from './Customers/CustomersClient';
import * as OrdersClient from './Orders/OrdersClient';

export const defaultGray = "rgb(248, 249, 250)";

export const green = "#27AE60"
export const yellow = "#F39C12";
export const red = "#CB4335";
export const violet = "#7D3C98";

export function start() {

  Navigator.addSettings(new EntitySettings(AccessTokenEntity, t => import('./Templates/AccessToken')));

  Navigator.addSettings(new EntitySettings(ProjectEntity, a => import('./Templates/Project'), { modalSize: 'xl' }));
  Navigator.addSettings(new EntitySettings(ProjectMemberEntity, a => import('./Templates/ProjectMember')));
  Navigator.addSettings(new EntitySettings(ExternalProjectMemberEntity, a => import('./Templates/ExternalProjectMemeber')));
  Navigator.addSettings(new EntitySettings(ProjectPositionEntity, undefined, { autocompleteConstructor: "name" }));
  Navigator.addSettings(new EntitySettings(CompanyEntity, undefined, { autocompleteConstructor: "name" }));


  AlertToast.icons[ProjectAlert.AddedAsMemberOfProject.key!] = <FontAwesomeIcon icon="users" color={green} />
  AlertToast.icons[ProjectAlert.RemovedAsMemberOfProject.key!] = <FontAwesomeIcon icon="users-slash" color={red} />
  AlertToast.icons[ProjectAlert.NewProjectMember.key!] = <FontAwesomeIcon icon="users" color={green} />
  AlertToast.icons[ProjectAlert.ProjectMemberRemoved.key!] = <FontAwesomeIcon icon="users-slash" color={red} />

  Widgets.onWidgets.push(ctx => {

    var entity = ctx.ctx.value;

    if (!entity.isNew)
      if (ProjectEntity.isInstance(entity))
        return <NotificationConfigWidget lite={toLite(entity)} />;

    return undefined;
  });

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.Archive, {
    hideOnCanExecute: true,
    confirmMessage: eoc => ProjectMessage.AreYouSureYouWantToArchiveTheProject0.niceToString(getToString(eoc.entity)),
    color: "warning"
  }));

  Operations.addSettings(new EntityOperationSettings(ProjectOperation.Delete, {
    hideOnCanExecute: true,
  }));


  Operations.addSettings(new Operations.EntityOperationSettings(ProjectMemberOperation.CopyToAnotherProject, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromLite(coc.context.lites[0], coc.operationInfo.key, project).then(() => {
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    },
    contextualFromMany: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromMultiple(coc.context.lites, coc.operationInfo.key, {}, project).then(report => {
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    }
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(ExternalProjectMemberOperation.CopyToAnotherProject, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ExternalProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromLite(coc.context.lites[0], coc.operationInfo.key, project).then(() => {
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    },
    contextualFromMany: {
      isVisible: () => true,
      onClick: coc => getOtherProject(coc.getValueFromSearchControl(ExternalProjectMemberEntity.token(pm => pm.project))).then(project => {
        if (project == null)
          return;

        return Operations.API.constructFromMultiple(coc.context.lites, coc.operationInfo.key, {}, project).then(report => {
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
          Navigator.view(project);
        });
      })
    }
  }));

  Finder.registerPropertyFormatter(ProjectEntity.tryPropertyRoute(a => a.description), new Finder.CellFormatter((cell, ctx) => {
    return cell && <HtmlViewer text={cell} />;
  }, true));

  Finder.addSettings({
    queryName: ProjectEntity,
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
        filters: [
          { token: "Entity.Id", operation: "EqualTo" },
          { token: "Entity.ToString", operation: "Contains" },
          { token: ProjectEntity.token(a => a.entity.description), operation: "Contains" },
        ]
      },
      {
        pinned: { label: ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
        token: ProjectEntity.token(a => a.state),
        value: ProjectState.value("Active"),
      }
    ]
  });

  OrdersClient.start();
  CustomersClient.start();
}

export function getUserAbbreviation(firstName: string, lastName: string) {

  var firstName = firstName.trim().toUpperCase().substring(0, 1);
  var lastName = lastName.trim().toUpperCase().substring(0, 2);

  return firstName + lastName;
}

export function getOtherProject(sourceProject?: Lite<ProjectEntity> | undefined) {
  if (!sourceProject)
    return Promise.resolve();

  return Finder.find<ProjectEntity>({
    queryName: ProjectEntity,
    filterOptions: [
      { token: ProjectEntity.token(a => a.entity), operation: 'DistinctTo', value: sourceProject, frozen: true }
    ]
  });
}

export function getProject() {
  return Finder.find<ProjectEntity>({
    queryName: ProjectEntity,
    filterOptions: [{
      token: ProjectEntity.token(a => a.entity).expression<UserEntity[]>("UsersWithProtocolAccessWrite").any(), value: AuthClient.currentUser(),
      pinned: { column: 3, row: 0, label: "Only for me", active: "Checkbox_Checked" }
    }]
  });
}

export function getProjectCustomers(proj: Lite<ProjectEntity>) {
  return Finder.fetchLites({
    queryName: CustomerEntity,
    filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: proj }]
  });
}

export module API {
  export function notificationConfig(target: Lite<ProjectEntity>): Promise<NotificationResult> {
    return ajaxPost({ url: `/api/notificationConfig` }, target);
  }


  export function changeNotificationConfig(target: Lite<ProjectEntity>): Promise<void> {
    return ajaxPost({ url: `/api/changeNotificationConfig` }, target);
  }
}

export interface NotificationResult {
  overriden: boolean;
  receiveNotifications: boolean;
}

export interface OutlookEvent {
  id: string;
  seriesMasterId: string | null;
  iCalUId: string | null;
  subject: string;
  start: string;
  end: string;
  isFullDay: boolean;
  webLink: string;
  isCancelled: boolean | null;
  attendees: { emailAddress: string, name: string }[];
}

