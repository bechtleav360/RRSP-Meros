import * as React from 'react'
import { ajaxGet, ajaxPost } from '@framework/Services';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Lite, toLite, getToString, SearchMessage, Entity } from '@framework/Signum.Entities';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import * as Widgets from '@framework/Frames/Widgets';
import { AccessTokenEntity, CompanyEntity, ExternalProjectMemberEntity, ExternalProjectMemberOperation, PlanningGroupEntity, ProjectAlert, ProjectArtifactEntity, ProjectArtifactGroupEntity, ProjectClassificationEntity, ProjectClassificationItemEntity, ProjectEntity, ProjectLiteModel, ProjectMemberEntity, ProjectMemberOperation, ProjectMessage, ProjectOperation, ProjectPermission, ProjectPositionEntity, ProjectState, ProjectTab, ProjectType, ProtocolAccess, StakeholderEmailRecipientsModel } from './Meros.Project';
import NotificationConfigWidget from './Templates/NotificationConfigWidget';
import HtmlViewer from './Templates/HtmlViewer'
import { CustomerEntity } from './Customers/Meros.Project.Customers';
import { CustomersClient } from './Customers/CustomersClient';
import { OrdersClient } from './Orders/OrdersClient';
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';
import { PropertyRoute, TypeContext } from '@framework/Lines';
import { SearchControl } from '@framework/Search';
import { classes } from '@framework/Globals';
import { useAPI } from '@framework/Hooks';
import * as AppContext from "@framework/AppContext"
import { FileImage, FileImageLine } from '@extensions/Signum.Files/Files';
import { OrderProjectEntity, OrderState } from './Orders/Meros.Project.Orders';
import { QueryString } from '../../Framework/Signum/React/QueryString';
import { PropertyRouteEntity } from '../../Framework/Signum/React/Signum.Basics';

export namespace ProjectClient {
  
  export const defaultGray = "rgb(248, 249, 250)";
  
  export const green = "#27AE60"
  export const yellow = "#F39C12";
  export const red = "#CB4335";
  export const violet = "#7D3C98";
  
  export function start(): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.Project", () => import("./Changelog"));
  
    Navigator.addSettings(new EntitySettings(AccessTokenEntity, t => import('./Templates/AccessToken')));
  
    Navigator.addSettings(new EntitySettings(ProjectEntity, a => import('./Templates/Project'),
      {
        isCreable: AppContext.isPermissionAuthorized(ProjectPermission.CanCreateProject) ? 'Always' : 'Never', modalMaxWidth: true,
        onView: (e, viewOptions) => {
          var subTitle = '';
          var id = '';
          if (ProjectEntity.isLite(e)) {
            subTitle = ProjectType.niceToString((e.model as ProjectLiteModel).type);
            id = e.id?.toString() ?? '';
          } else if (ProjectEntity.isInstance(e)) {
            subTitle = ProjectType.niceToString(e.type);
            id = e.id?.toString() ?? '';
          } else {
            subTitle = ProjectType.niceToString(e.entity.type);
            id = e.entity.id?.toString() ?? '';
          }
          return Navigator.viewDefault(e, {
            subTitle: subTitle + ' ' + id,
            ...viewOptions
          });
        }
      }));
    Navigator.addSettings(new EntitySettings(ProjectMemberEntity, a => import('./Templates/ProjectMember')));
    Navigator.addSettings(new EntitySettings(ExternalProjectMemberEntity, a => import('./Templates/ExternalProjectMemeber')));
    Navigator.addSettings(new EntitySettings(ProjectPositionEntity, undefined, { autocompleteConstructor: "name" }));
    Navigator.addSettings(new EntitySettings(CompanyEntity, undefined, { autocompleteConstructor: "name" }));
    Navigator.addSettings(new EntitySettings(PlanningGroupEntity, a => import('./Templates/PlanningGroup')));
    Navigator.addSettings(new EntitySettings(StakeholderEmailRecipientsModel, t => import('./Templates/StakeholderEmailRecipientsModel'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(ProjectClassificationItemEntity, a => import('./Templates/ProjectClassificationItem')));
    Navigator.addSettings(new EntitySettings(ProjectClassificationEntity, a => import('./Templates/ProjectClassification')));
    Navigator.addSettings(new EntitySettings(ProjectArtifactGroupEntity, a => import('./Templates/ProjectArtifactGroup')));
    Navigator.addSettings(new EntitySettings(ProjectArtifactEntity, a => import('./Templates/ProjectArtifact')));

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

    Operations.addSettings(new EntityOperationSettings(ProjectOperation.Reactivate, {
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectOperation.Archive, {
      hideOnCanExecute: true,
      confirmMessage: eoc => ProjectMessage.AreYouSureYouWantToArchiveTheProject0.niceToString(getToString(eoc.entity)),
      color: "warning"
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProjectOperation.Delete, {
      hideOnCanExecute: true,
      group: { key: "Delete", text: () => ProjectMessage.Delete.niceToString(), color: 'danger' }
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectOperation.DeleteWithAlternative, {
      hideOnCanExecute: true,
      group: { key: "Delete", text: () => ProjectOperation.Delete.key },
      icon: "code-branch",
      onClick: eoc => Finder.find({
        queryName: ProjectEntity,
        filterOptions: [{ token: ProjectEntity.token(a => a.entity), operation: "DistinctTo", value: eoc.entity }],
      }).then(alt => alt && eoc.defaultClick(alt))
    }));

  
    Operations.addSettings(new EntityOperationSettings(ProjectMemberOperation.CopyToAnotherProject, {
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
  
    Operations.addSettings(new EntityOperationSettings(ExternalProjectMemberOperation.CopyToAnotherProject, {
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
          pinned: { label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 1 },
          token: ProjectEntity.token(a => a.state),
          value: ProjectState.value("Active"),
        },
        {
          pinned: { active: "Checkbox_Unchecked", column: 2 },
          token: ProjectEntity.token(a => a.entity.isInternal),
          value: true
        }
      ]
    });

    if (ProjectEntity.tryTypeInfo()) {
      addProjectItem('Configuration', {
        order: 1.5, title: ProjectEntity.nicePropertyName(prj => prj.organizationChart), icon: "sitemap",
        component: ctx => <div style={{ overflowX: 'hidden' }}><FileImageLine ctx={ctx.subCtx(prj => prj.organizationChart)} /></div>
      });
      addProjectItem('Execution', {
        order: 1.5, title: ProjectEntity.nicePropertyName(prj => prj.organizationChart), icon: "sitemap",
        component: ctx => <FileImage file={ctx.value.organizationChart} placeholderSrc={ProjectEntity.nicePropertyName(prj => prj.organizationChart)} />
      });
      addProjectItem('Execution', { order: 2, title: ProjectMemberEntity.nicePluralName(), icon: "users", component: ctx => <ProjectExecutionProjectMember ctx={ctx} /> });
    }
    
    OrdersClient.start();
    CustomersClient.start();
  }
  
  export function getUserAbbreviation(firstName: string, lastName: string): string {
  
    var firstName = firstName.trim().toUpperCase().substring(0, 1);
    var lastName = lastName.trim().toUpperCase().substring(0, 2);
  
    return firstName + lastName;
  }

  export function getOtherProject(sourceProject?: Lite<Entity> | undefined): Promise<Lite<ProjectEntity> | undefined> {
    if (!sourceProject)
      return Promise.resolve(undefined);
  
    return Finder.find<ProjectEntity>({
      queryName: ProjectEntity,
      filterOptions: [
        ProjectEntity.isLite(sourceProject) ? { token: ProjectEntity.token(a => a.entity), operation: 'DistinctTo', value: sourceProject, frozen: true } : undefined
      ]
    });
  }
  
  export function getProject(): Promise<Lite<ProjectEntity> | undefined> {
    return Finder.find<ProjectEntity>({
      queryName: ProjectEntity,
      filterOptions: [{
        token: ProjectEntity.token(a => a.entity).expression<UserEntity[]>("UsersWithProtocolAccessWrite").any(), value: AuthClient.currentUser(),
        pinned: { column: 3, row: 0, label: ProjectMessage.OnlyForMe.niceToString(), active: "Checkbox_Checked" }
      }]
    });
  }
  
  export function getOrderProject(): Promise<Lite<OrderProjectEntity> | undefined> {
    return Finder.find<OrderProjectEntity>({
      queryName: OrderProjectEntity,
      filterOptions: [{
        token: OrderProjectEntity.token(a => a.state), value: OrderState.value("Active"),
        pinned: { column: 3, row: 0, label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked" }
      }]
    });
  }

  export function getProjectCustomers(proj: Lite<ProjectEntity>): Promise<Lite<CustomerEntity>[]> {
    return Finder.fetchLites({
      queryName: CustomerEntity,
      filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: proj }]
    });
  }
  
  export function SyncTypeIconName(p: { syncType: string }): IconProp {
    switch (p.syncType) {
      case 'Confluence': return ["fab", 'confluence'];
      case 'JIRA': return ["fab", 'jira'];
      case 'TFS': return 'cloud';
      default: return 'question';
    }
  }
  
  export namespace API {
    export function notificationConfig(target: Lite<ProjectEntity>): Promise<NotificationResult> {
      return ajaxPost({ url: `/api/notificationConfig` }, target);
    }
  
    export function changeNotificationConfig(target: Lite<ProjectEntity>): Promise<void> {
      return ajaxPost({ url: `/api/changeNotificationConfig` }, target);
    }
  
    export function validateProjectSecret(projectSecret: ProjectSecret): Promise<boolean> {
      return ajaxPost({ url: `/api/promt/validateProjectSecret` }, projectSecret);
    }
  
    export function getStakeholderEmailRecipients(lite: Lite<ProjectEntity>): Promise<StakeholderEmailRecipientsModel> {
      return ajaxGet({ url: `/api/promt/getStakeholderEmailRecipients/${lite.id}` });
    }

    export function getOrderProjectStakeholderEmailRecipients(lite: Lite<OrderProjectEntity>): Promise<StakeholderEmailRecipientsModel> {
      return ajaxGet({ url: `/api/promt/getOrderProjectStakeholderEmailRecipients/${lite.id}` });
    }

    export function getPropertyRoute(propertyRoute: PropertyRoute): Promise<PropertyRouteEntity | null> {
      return ajaxGet({ url: "/api/promt/propertyRoute?" + QueryString.stringify({ typeName: propertyRoute.parent!.rootType!.name, propertyPath: propertyRoute.propertyPath() }) });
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
  
  export interface ProjectItem {
    order: number;
    title: string;
    icon?: IconProp;
    component: (ctx: TypeContext<ProjectEntity>) => React.ReactElement | null;
  }
  

  export function addProjectItem(phase: ProjectTab, item: ProjectItem): void {
    if (ProjectItems[phase] && ProjectItems[phase]!.some(pi => pi.title == item.title))
      return;
    var a = ProjectItems[phase];
    if (a)
      a.push(item);
    else
      ProjectItems[phase] = [item];
  }
  
  export namespace Options {
    export let HasSyncIntegration = (p: ProjectEntity) => false;
    export let GetProtocolAccess: (p: ProjectEntity) => Promise<ProtocolAccess>;
    export let ProjectMemberCheckbox: (ctx: TypeContext<ProjectEntity>) => React.ReactElement | null;
  }
   
  export function stripHtml(html: string): string {
    let tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  }
}

export function SyncTypeIcon(p: { syncType: string }): React.JSX.Element {
  switch (p.syncType) {
    case 'Confluence': return (<FontAwesomeIcon icon={["fab", 'confluence']} color='#146ce2' title="Confluence" />);
    case 'JIRA': return (<FontAwesomeIcon icon={["fab", 'jira']} color="#2580f7" title="Jira" />);
    case 'TFS': return (<FontAwesomeIcon icon='cloud' color="#0071ca" title="Azure DevOps" />);
    default: return (<FontAwesomeIcon icon='question' />);
  }
}

const ProjectItems: { [P in ProjectTab]?: ProjectClient.ProjectItem[] } = {};

export function ProjectItemsComponent(p: { tab: ProjectTab, ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  const [selected, setSelected] = React.useState<string | undefined>(ProjectItems[p.tab]?.orderBy(i => i.order).firstOrNull()?.title);

  var selectedItem = ProjectItems[p.tab]?.single(item => item.title == selected);

  return (<div>
    <div className='row'>
      <div className='col-2 px-1' style={{ overflow: 'hidden' }}>
        <nav className="nav nav-pills flex-column">
          {ProjectItems[p.tab]?.orderBy(item => item.order).map(item => <a key={item.title} className={classes('nav-link p-1', selected == item.title ? "active" : "")} href="#" onClick={e => { e.preventDefault(); setSelected(item.title) }}>{item.icon ? <FontAwesomeIcon className='mx-1' icon={item.icon} /> : undefined} {item.title}</a>)}
        </nav>
      </div>
      <div className='col-10 px-2' style={{ border: 0, borderLeft: 1, borderColor: "#e5e5e5", borderStyle: 'solid', minHeight: 450, maxHeight: 450, overflow: 'auto' }}  key={selected as string}>
        {selectedItem && selectedItem.component(p.ctx)}
      </div>
    </div>
  </div>)
}

function ProjectExecutionProjectMember(p: { ctx: TypeContext<ProjectEntity> }) {
  var ctx = p.ctx;
  var protocolAccess = useAPI(() => ProjectClient.Options.GetProtocolAccess != null ? ProjectClient.Options.GetProtocolAccess(ctx.value) :
    ctx.value.isNew ? Promise.resolve(ProtocolAccess.value("None")) :
      Finder.getResultTable({
        queryName: ProjectMemberEntity,
        filterOptions: [
          { token: ProjectMemberEntity.token(a => a.project), value: ctx.value },
          { token: ProjectMemberEntity.token(a => a.user), value: AppContext.currentUser }
        ],
        columnOptions: [{ token: ProjectMemberEntity.token(a => a.entity.protocolAccess) }],
        columnOptionsMode: "ReplaceAll"
      }).then(a => a.rows[0]?.columns[0] as ProtocolAccess ?? ProtocolAccess.value("None")),
    [ctx.value]);

  if (ctx.value.isNew)
    return null;

  return <div style={{ overflowX: 'hidden' }}>
    <SearchControl findOptions={{
      queryName: ProjectMemberEntity,
      filterOptions: [
        { token: ProjectMemberEntity.token(a => a.project), value: ctx.value },
        {
          token: ProjectMemberEntity.token(a => a.entity.user).getToString(),
          operation: "Contains",
          value: null,
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
        }
      ],
    }}
      onCreate={() =>
        Finder.find<UserEntity>({
          queryName: UserEntity,
          filterOptions: [{
            token: UserEntity.token(a => a.entity).expression("Projects").notAny(),
            value: ctx.value,
          }]
        }).then(u => Navigator.view(ProjectMemberEntity.New({
          project: toLite(ctx.value),
          protocolAccess: "Read",
          projectAccess: "Write",
          user: u,
          dontDeleteOnSync: ProjectClient.Options.HasSyncIntegration(ctx.value)
        })))
      } />
    {ProjectClient.Options.ProjectMemberCheckbox?.(ctx)}
    <hr />
    <h4>{ProjectMessage.ExternalProjectMembersForMeetingProtocols.niceToString()} </h4>
    <SearchControl findOptions={{
      queryName: ExternalProjectMemberEntity,
      filterOptions: [
        { token: ExternalProjectMemberEntity.token(a => a.project), value: ctx.value, frozen: true },
        {
          token: ExternalProjectMemberEntity.token(a => a.entity).getToString(),
          operation: "Contains",
          value: null,
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
        }
      ],
    }}
      create={protocolAccess == "Write"}
    />
  </div>;
}

export function downloadSVG(svg: SVGSVGElement, fileName: string): void {

  if (svg == null)
    return;

  const data = (new XMLSerializer()).serializeToString(svg);
  const svgBlob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });

  const url = URL.createObjectURL(svgBlob);

  const a = document.createElement('a');
  a.download = `${fileName}.svg`;
  document.body.appendChild(a);
  a.href = url;
  a.click();
  a.remove();
}

