import * as React from 'react'
import { RouteObject } from 'react-router'
import { OverlayTrigger, Popover } from 'react-bootstrap';
import { ajaxGet, ajaxPost } from '@framework/Services';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Lite, toLite, getToString, SearchMessage, Entity, MixinEntity, getMixin, liteKey, isEntityPack } from '@framework/Signum.Entities';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { AlertToast } from '@extensions/Signum.Alerts/AlertDropdown';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import * as Widgets from '@framework/Frames/Widgets';
import {
  AccessLevel,
  AccessTokenEntity, CompanyEntity, DomainRoleEntity, ExternalMemberEntity, ExternalProjectMemberOperation, IDomainEntity, PlanningGroupEntity,

  ProjectAlert, ProjectArtifactEntity, ProjectArtifactGroupEntity, ProjectClassificationEntity, ProjectClassificationItemEntity,
  ProjectEntity, MemberEntity, MemberOperation, ProjectMessage, ProjectOperation, ProjectPermission, ProjectPositionEntity,
  DomainState, ProjectTab, StakeholderEmailRecipientsModel,
  DomainLevel, DomainRolePortfolioMixin, ProgramEntity, PortfolioEntity, DomainRoleMessage, ProgressType
} from './Meros.Project';
import NotificationConfigWidget from './Templates/NotificationConfigWidget';
import HtmlViewer from './Templates/HtmlViewer'
import { CustomerEntity } from './Customers/Meros.Project.Customers';
import { CustomersClient } from './Customers/CustomersClient';
import { OrdersClient } from './Orders/OrdersClient';
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';
import { AutoLine, EnumLine, FindOptionsAutocompleteConfig, PropertyRoute, TypeContext } from '@framework/Lines';
import { SearchControl } from '@framework/Search';
import { classes } from '@framework/Globals';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import * as AppContext from "@framework/AppContext"
import { FileImage, FileImageLine } from '@extensions/Signum.Files/Files';
import { OrderProjectEntity, OrderState } from './Orders/Meros.Project.Orders';
import { QueryString } from '../../Framework/Signum/React/QueryString';
import { PropertyRouteEntity } from '../../Framework/Signum/React/Signum.Basics';
import CopyLiteButton from '../../Framework/Signum/React/Components/CopyLiteButton';
import CopyLinkButton from '../../Framework/Signum/React/Components/CopyLinkButton';
import { isPermissionAuthorized } from '@framework/AppContext';
import { JSX } from 'react/jsx-runtime';
import { Constructor } from '../../Framework/Signum/React/Constructor';
import { getTypeInfos, queryAllowedInContext, Type } from '@framework/Reflection';
import { LinkButton } from '../../Framework/Signum/React/Basics/LinkButton';
import { TypeBadge } from '../../Framework/Signum/React/Lines/AutoCompleteConfig';
import { TypeAllowed, TypeAllowedBasic } from '../../Framework/Extensions/Signum.Authorization/Rules/Signum.Authorization.Rules';

export namespace ProjectClient {

  export const defaultGray = "rgb(248, 249, 250)";

  export const green = "#27AE60"
  export const yellow = "#F39C12";
  export const red = "#CB4335";
  export const violet = "#7D3C98";

  export function start(options: { routes: RouteObject[] }): void {

    ChangeLogClient.registerChangeLogModule("Meros.Project", () => import("./Changelog"));

    Navigator.addSettings(new EntitySettings(AccessTokenEntity, t => import('./Templates/AccessToken')));

    Navigator.addSettings(new EntitySettings(ProjectEntity, a => import('./Templates/Project'), {
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreateProject) ? 'IsSearch' : 'Never',
      isViewableFunction: e => isEntityPack(e) ? e.entity.isNew || queryAllowedInContext(ProjectEntity, toLite(e.entity)) : queryAllowedInContext(ProjectEntity, e),
      modalMaxWidth: true,
      autocomplete: (fo, showType) => {
        return new FindOptionsAutocompleteConfig(str => fo?.filterOptions ? fo : ({
          queryName: ProjectEntity,
          includeDefaultFilters: true,
          filterOptions: [str ? null : {
            token: ProjectEntity.token(a => a.entity).expression<Lite<MemberEntity>>("MyMember"),
            operation: "DistinctTo",
            value: null
          }]
        }), {
          minLength: 0,
          showType: showType,
          notFoundMessage: fo?.filterOptions ? undefined : ProjectMessage.No0AssignedToYou.niceToString(ProjectEntity.nicePluralName())
        })
      }
    }));

    Navigator.addSettings(new EntitySettings(MemberEntity, a => import('./Templates/Member')));
    Navigator.addSettings(new EntitySettings(ExternalMemberEntity, a => import('./Templates/ExternalMemeber')));
    Navigator.addSettings(new EntitySettings(ProjectPositionEntity, undefined, { autocompleteConstructor: "name" }));
    Navigator.addSettings(new EntitySettings(CompanyEntity, undefined, { autocompleteConstructor: "name" }));
    Navigator.addSettings(new EntitySettings(PlanningGroupEntity, a => import('./Templates/PlanningGroup')));
    Navigator.addSettings(new EntitySettings(StakeholderEmailRecipientsModel, t => import('./Templates/StakeholderEmailRecipientsModel'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(ProjectClassificationItemEntity, a => import('./Templates/ProjectClassificationItem')));
    Navigator.addSettings(new EntitySettings(ProjectClassificationEntity, a => import('./Templates/ProjectClassification'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(ProjectArtifactGroupEntity, a => import('./Templates/ProjectArtifactGroup')));
    Navigator.addSettings(new EntitySettings(ProjectArtifactEntity, a => import('./Templates/ProjectArtifact')));
    Navigator.addSettings(new EntitySettings(DomainRoleEntity, a => import('./Templates/DomainRole')));

    Navigator.getSettings(PlanningGroupEntity)!.autocomplete = (fo, showType) => {

      var acc = new FindOptionsAutocompleteConfig({
        ...fo ?? { queryName: PlanningGroupEntity },
        columnOptions: [{ token: PlanningGroupEntity.token(a => a.entity.users).count() }],
        columnOptionsMode: "ReplaceAll",
        includeDefaultFilters: true,
      }, {
        requiresInitialLoad: true,
        customRenderItem: (row, table, hl) => <span style={{ wordBreak: "break-all", whiteSpace: "nowrap" }} title={getToString(row.entity)}>
          <span className={classes("user-circle", "group", "me-1")} style={{ color: "white", backgroundColor: "#444" }} title={UserEntity.niceCount(row.columns[0] as number)}>
            {row.columns[0]}
          </span>
          {hl.highlight(getToString(row.entity))}
          {showType && <TypeBadge entity={row.entity!} />}
        </span>,
      });
      return acc;
    }


    Finder.formatRules.push({
      name: "ProjectProgressType",
      isApplicable: qt => qt.type.name == ProgressType.typeName,
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <div style={{ display: "inline-block", color: getStatusColor(cell) }}>
          <FontAwesomeIcon icon={"circle"} title={cell} />
        </div> : undefined, false, "centered-cell");
      }
    });



    DomainRoleOptions.register(d => d.project, ["Project"]);
    DomainRoleOptions.registerMixin(DomainRolePortfolioMixin, b => b.portfolio, ["Portfolio"]);
    DomainRoleOptions.registerMixin(DomainRolePortfolioMixin, b => b.program, ["Program"]);
    DomainRoleOptions.register(d => d.member, ["Project", "Program", "Portfolio"]);

    AlertToast.icons[ProjectAlert.AddedAsMemberOfProject.key!] = <FontAwesomeIcon aria-hidden={true} icon="users" color={green} />
    AlertToast.icons[ProjectAlert.RemovedAsMemberOfProject.key!] = <FontAwesomeIcon aria-hidden={true} icon="users-slash" color={red} />
    AlertToast.icons[ProjectAlert.NewProjectMember.key!] = <FontAwesomeIcon aria-hidden={true} icon="users" color={green} />
    AlertToast.icons[ProjectAlert.ProjectMemberRemoved.key!] = <FontAwesomeIcon aria-hidden={true} icon="users-slash" color={red} />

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


    Operations.addSettings(new EntityOperationSettings(MemberOperation.CopyToAnotherProject, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        onClick: coc => getOtherProject(coc.getValueFromSearchControl(MemberEntity.token(pm => pm.domain))).then(project => {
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
        onClick: coc => getOtherProject(coc.getValueFromSearchControl(MemberEntity.token(pm => pm.domain))).then(project => {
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
        onClick: coc => getOtherProject(coc.getValueFromSearchControl(ExternalMemberEntity.token(pm => pm.domain))).then(project => {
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
        onClick: coc => getOtherProject(coc.getValueFromSearchControl(ExternalMemberEntity.token(pm => pm.domain))).then(project => {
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
          value: DomainState.value("Active"),
        }
      ]
    });

    if (ProjectEntity.tryTypeInfo()) {
      addProjectItem('Configuration', {
        order: 1.5, title: ProjectEntity.nicePropertyName(prj => prj.organizationChart), icon: "sitemap",
        component: ctx => <div style={{ overflowX: 'hidden' }}><FileImageLine ctx={ctx.subCtx(prj => prj.organizationChart)} accept="image/*" /></div>
      });
      addProjectItem('Execution', {
        order: 1.5, title: ProjectEntity.nicePropertyName(prj => prj.organizationChart), icon: "sitemap",
        component: ctx => <FileImage file={ctx.value.organizationChart} placeholderSrc={ProjectEntity.nicePropertyName(prj => prj.organizationChart)} />
      });
      addProjectItem('Execution', {
        order: 2, title: ProjectMessage.Members.niceToString(), icon: "users",
        component: ctx => <ProjectExecutionProjectMember ctx={ctx} />
      });
    }

    OrdersClient.start();
    CustomersClient.start();
  }

  export function getStatusColor(status: ProgressType | undefined): string {
    return status == "Ok" ? "#6BB700" :
      status == "Warning" ? "#FFAA44" :
        status == "Danger" ? "#E4032E" : "white"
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
      filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Domains").any(), value: proj }]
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
    export function getParent(domain: Lite<IDomainEntity>): Promise<Lite<IDomainEntity> | null> {
      return ajaxPost({ url: `/api/getParent` }, domain);
    }

    export function notificationConfig(target: Lite<IDomainEntity>): Promise<NotificationResult> {
      return ajaxPost({ url: `/api/notificationConfig` }, target);
    }

    export function changeNotificationConfig(target: Lite<IDomainEntity>): Promise<void> {
      return ajaxPost({ url: `/api/changeNotificationConfig` }, target);
    }

    export function validateProjectSecret(projectSecret: ProjectSecret): Promise<boolean> {
      return ajaxPost({ url: `/api/promt/validateProjectSecret` }, projectSecret);
    }

    export function getStakeholderEmailRecipients(lite: Lite<IDomainEntity>): Promise<StakeholderEmailRecipientsModel> {
      return ajaxGet({ url: `/api/promt/getStakeholderEmailRecipients/${liteKey(lite)}` });
    }

    export function getPropertyRoute(propertyRoute: PropertyRoute): Promise<PropertyRouteEntity | null> {
      return ajaxGet({ url: "/api/promt/propertyRoute?" + QueryString.stringify({ typeName: propertyRoute.parent!.rootType!.name, propertyPath: propertyRoute.propertyPath() }) });
    }

    export function getAccessLevelHelp(): Promise<{ [key: string]: DomainRolePropertyHelp }> {
      return ajaxGet({ url: `/api/promt/accessLevelHelp` });
    }
  }

  export interface DomainRolePropertyHelp {
    propertyRoute: string;
    types: { [typeName: string]: DomainRoleTypeHelp };
  }

  export interface DomainRoleTypeHelp {
    cleanName: string;
    niceName: string;
    accessMapping: { [key: string]: TypeAllowedBasic };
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
    if (projectItems[phase] && projectItems[phase]!.some(pi => pi.title == item.title))
      return;
    var a = projectItems[phase];
    if (a)
      a.push(item);
    else
      projectItems[phase] = [item];
  }

  export function hasProjectItems(phase: ProjectTab): boolean {
    const array = projectItems[phase]
    return array != null && array.length > 0;
  }

  export namespace Options {
    export let HasSyncIntegration = (p: ProjectEntity) => false;
    export let GetProtocolAccess: (p: IDomainEntity) => Promise<AccessLevel>;
    export let ProjectMemberCheckbox: (ctx: TypeContext<ProjectEntity>) => React.ReactElement | null;
  }

  export function stripHtml(html: string): string {
    let tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  }

  export function ProjectExecutionProjectMember(p: { ctx: TypeContext<ProjectEntity> }): JSX.Element | null {
    var ctx = p.ctx;
    var protocolAccess = AccessLevel.value("None");

    if (ctx.value.isNew)
      return null;

    return <div style={{ overflowX: 'hidden' }}>
      <SearchControl findOptions={{
        queryName: MemberEntity,
        filterOptions: [
          { token: MemberEntity.token(a => a.domain), value: ctx.value },
          {
            token: MemberEntity.token(a => a.entity.user).getToString(),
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
              token: UserEntity.token(a => a.entity).expression("Domains").notAny(),
              value: ctx.value,
            }]
          }).then(u => Navigator.view(MemberEntity.New({
            domain: toLite(ctx.value),
            user: u,
            dontDeleteOnSync: ProjectClient.Options.HasSyncIntegration(ctx.value)
          })))
        } />
      {ProjectClient.Options.ProjectMemberCheckbox?.(ctx)}
      <hr />
      <h4>{ProjectMessage.ExternalProjectMembersForMeetingProtocols.niceToString()} </h4>
      <SearchControl findOptions={{
        queryName: ExternalMemberEntity,
        filterOptions: [
          { token: ExternalMemberEntity.token(a => a.domain), value: ctx.value, frozen: true },
          {
            token: ExternalMemberEntity.token(a => a.entity).getToString(),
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
}

export function SyncTypeIcon(p: { syncType: string }): React.JSX.Element {
  switch (p.syncType) {
    case 'Confluence': return (<FontAwesomeIcon icon={["fab", 'confluence']} color='#146ce2' title="Confluence" />);
    case 'JIRA': return (<FontAwesomeIcon icon={["fab", 'jira']} color="#2580f7" title="Jira" />);
    case 'TFS': return (<FontAwesomeIcon icon='cloud' color="#0071ca" title="Azure DevOps" />);
    default: return (<FontAwesomeIcon icon='question' />);
  }
}

const projectItems: { [P in ProjectTab]?: ProjectClient.ProjectItem[] } = {};

export function ProjectItemsComponent(p: { tab: ProjectTab, ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;
  const [selected, setSelected] = React.useState<string | undefined>(projectItems[p.tab]?.orderBy(i => i.order).firstOrNull()?.title);

  var selectedItem = projectItems[p.tab]?.single(item => item.title == selected);

  return (<div>
    <div className='row'>
      <div className='col-2 px-1' style={{ overflow: 'hidden' }}>
        <nav className="nav nav-pills flex-column">
          {projectItems[p.tab]?.orderBy(item => item.order).map(item =>
            <LinkButton
              key={item.title}
              className={classes('nav-link p-1', selected == item.title ? "active" : "")}
              title={undefined}
              onClick={e => { setSelected(item.title) }}>
              {item.icon ? <FontAwesomeIcon aria-hidden={true} className='mx-1' icon={item.icon} /> : undefined} {item.title}
            </LinkButton>)}
        </nav>
      </div>
      <div className='col-10 px-2' style={{ border: 0, borderLeft: 1, borderColor: "#e5e5e5", borderStyle: 'solid', minHeight: 450, maxHeight: 450, overflow: 'auto' }} key={selected as string}>
        {selectedItem && selectedItem.component(p.ctx)}
      </div>
    </div>
  </div>)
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

export namespace DomainRoleOptions {
  export const accessRules: Record<string, AccessRule> = {};

  export function register(field: (m: DomainRoleEntity) => AccessLevel, levelsOrPr: PropertyRoute | DomainLevel[]): void {


    if (DomainRoleEntity.tryTypeInfo() == null)
      return;

    const levels: DomainLevel[] = levelsOrPr instanceof PropertyRoute ? domainLevels(levelsOrPr) : levelsOrPr;
    const accessPr = PropertyRoute.root(DomainRoleEntity).addLambda(field);
    accessRules[accessPr.toString()] = {
      //render: (ctx) => <AutoLine ctx={ctx.subCtx(field)} />,
      render: (ctx, accessLevelData) => <AccessLevelLine ctx={ctx.subCtx(field)} accessLevelData={accessLevelData} />,
      clean: d => {
        var field = accessPr.member!.name.firstLower() as keyof DomainRoleEntity
        (d[field] as AccessLevel) = "None";
        d.modified = true;
      },
      isCompatible: d => levels.contains(d.level),
    };
  }

  export function registerMixin<M extends MixinEntity>(mixin: Type<M>, field: (m: M) => AccessLevel, levelsOrPr: DomainLevel[] | (PropertyRoute | undefined)): void {

    if (DomainRoleEntity.tryTypeInfo() == null || levelsOrPr == null)
      return;

    const levels: DomainLevel[] = levelsOrPr instanceof PropertyRoute ? domainLevels(levelsOrPr) : levelsOrPr;
    const accessPr = PropertyRoute.root(DomainRoleEntity).addMixin(mixin, field);
    accessRules[accessPr.toString()] = {
      render: (ctx, accessLevelData) => <AccessLevelLine ctx={ctx.subCtx(mixin).subCtx(field)} accessLevelData={accessLevelData} />,
      clean: d => {
        var m = getMixin(d, mixin) as M;
        var field = accessPr.member!.name.afterLast(".").firstLower() as keyof M;
        (m[field] as AccessLevel) = "None";
        m.modified = true;
      },
      isCompatible: d => levels.contains(d.level),
    };
  }
}

export function AccessLevelLine(p: { ctx: TypeContext<AccessLevel>, accessLevelData?: { [key: string]: ProjectClient.DomainRolePropertyHelp } }): React.ReactElement {

  const forceUpdate = useForceUpdate();

  return <EnumLine ctx={p.ctx} onChange={forceUpdate}
    helpText={() => p.accessLevelData && <AffectedTypes propHelp={p.accessLevelData[p.ctx.propertyRoute!.toString()]} access={p.ctx.value} />}
  />;

}
export function AffectedTypes(p: { propHelp: ProjectClient.DomainRolePropertyHelp, access: AccessLevel | null }): React.ReactElement {

  function getColor(tab: TypeAllowedBasic | null | undefined) {
    switch (tab) {

      case "None": return "red";
      case "Read": return "#FFAD00";
      case "Write": return "green";
      default: return undefined;
    }
  }

  const affectedTypes = Object.values(p.propHelp.types)
    .map(t => {
      var tab = p.access && t.accessMapping[p.access];
      var title = t.niceName + ": " + (tab ? TypeAllowedBasic.niceToString(tab) : DomainRoleMessage.NotDefined.niceToString());
      return <span style={{ color: getColor(tab) }} title={title} aria-label={title}>{t.niceName}</span>;
    })
    .joinHtml(", ");

  return DomainRoleMessage.Affects0.niceToString().formatHtml(affectedTypes);
}

export interface AccessRule {
  render: (dr: TypeContext<DomainRoleEntity>, accessLevelData?: { [key: string]: ProjectClient.DomainRolePropertyHelp }) => React.ReactElement;
  isCompatible: (dr: DomainRoleEntity) => boolean;
  clean: (dr: DomainRoleEntity) => void;
}

function domainLevels(pr: PropertyRoute): DomainLevel[] {
  var imp = getTypeInfos(pr.typeReference());

  return imp.map<DomainLevel | null>(t =>
    t.name == PortfolioEntity.typeName ? "Portfolio" :
      t.name == ProgramEntity.typeName ? "Program" :
        t.name == ProjectEntity.typeName ? "Project" :
          null).notNull();
}
