import * as React from 'react'
import { ajaxPost } from '@framework/Services';
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import { EntityOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import { Lite, toLite, getToString, SearchMessage } from '@framework/Signum.Entities';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import * as Widgets from '@framework/Frames/Widgets';
import { AccessTokenEntity, CompanyEntity, ExternalProjectMemberEntity, ExternalProjectMemberOperation, PlanningGroupEntity, ProjectAlert, ProjectEntity, ProjectMemberEntity, ProjectMemberOperation, ProjectMessage, ProjectOperation, ProjectPositionEntity, ProjectState } from './Meros.Project';
import NotificationConfigWidget from './Templates/NotificationConfigWidget';
import HtmlViewer from './Templates/HtmlViewer'
import { EntitySettings } from '@framework/Navigator';
import { CustomerEntity } from './Customers/Meros.Project.Customers';
import * as CustomersClient from './Customers/CustomersClient';
import * as OrdersClient from './Orders/OrdersClient';
import ProjectMember from './Templates/ProjectMember';
import { registerChangeLogModule } from '@framework/Basics/ChangeLogClient';

export const defaultGray = "rgb(248, 249, 250)";

export const green = "#27AE60"
export const yellow = "#F39C12";
export const red = "#CB4335";
export const violet = "#7D3C98";

export function start() {

  registerChangeLogModule("Project module", () => import("./Changelog"));

  Navigator.addSettings(new EntitySettings(AccessTokenEntity, t => import('./Templates/AccessToken')));

  Navigator.addSettings(new EntitySettings(ProjectEntity, a => import('./Templates/Project'), { modalSize: 'xl' }));
  Navigator.addSettings(new EntitySettings(ProjectMemberEntity, a => import('./Templates/ProjectMember')));
  Navigator.addSettings(new EntitySettings(ExternalProjectMemberEntity, a => import('./Templates/ExternalProjectMemeber')));
  Navigator.addSettings(new EntitySettings(ProjectPositionEntity, undefined, { autocompleteConstructor: "name" }));
  Navigator.addSettings(new EntitySettings(CompanyEntity, undefined, { autocompleteConstructor: "name" }));
  Navigator.addSettings(new EntitySettings(PlanningGroupEntity, a => import('./Templates/PlanningGroup')));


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
        pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: "Entity.Id", operation: "EqualTo" },
          { token: "Entity.ToString", operation: "Contains" },
          { token: ProjectEntity.token(a => a.entity.description), operation: "Contains" },
        ]
      },
      {
        pinned: { label: ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 1 },
        token: ProjectEntity.token(a => a.state),
        value: ProjectState.value("Active"),
      },
      {
        pinned: { active: "Checkbox_Unchecked", column: 2 },
        token: ProjectEntity.token(a => a.entity.isInternalProject),
        value: true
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
      pinned: { column: 3, row: 0, label: ProjectMessage.OnlyForMe.niceToString(), active: "Checkbox_Checked" }
    }]
  });
}

export function getProjectCustomers(proj: Lite<ProjectEntity>) {
  return Finder.fetchLites({
    queryName: CustomerEntity,
    filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: proj }]
  });
}

export function SyncTypeIcon(p: { syncType: string }) {
  switch (p.syncType) {
    case 'Confluence': return (<FontAwesomeIcon icon={["fab", 'confluence']} color='#146ce2' title="Confluence" />);
    case 'JIRA': return (<FontAwesomeIcon icon={["fab", 'jira']} color="#2580f7" title="Jira" />);
    case 'TFS': return (<FontAwesomeIcon icon='cloud' color="#0071ca" title="Azure DevOps" />);
    default: return (<FontAwesomeIcon icon='question' />);
  }
}

export module API {
  export function notificationConfig(target: Lite<ProjectEntity>): Promise<NotificationResult> {
    return ajaxPost({ url: `/api/notificationConfig` }, target);
  }

  export function changeNotificationConfig(target: Lite<ProjectEntity>): Promise<void> {
    return ajaxPost({ url: `/api/changeNotificationConfig` }, target);
  }

  export function validateProjectSecret(projectSecret: ProjectSecret): Promise<boolean> {
    return ajaxPost({ url: `/api/promt/validateProjectSecret` }, projectSecret);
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

interface ProjectSecret {
  project: Lite<ProjectEntity>;
  secretKey: string;
}
