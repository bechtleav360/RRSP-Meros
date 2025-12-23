import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import * as AppContext from "@framework/AppContext"
import { Lite, JavascriptMessage, getToString, EntityPack, getMixin, CorruptMixin, toLite, is, Entity } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { EntityLink, FilterOption, SearchValue } from '@framework/Search';
import { classes, softCast } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import ProtocolPointFilter from './Templates/ProtocolPointFilter';
import { TypeContext } from '@framework/Lines';
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { OverlayTrigger } from 'react-bootstrap'
import { Popover } from 'react-bootstrap'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { onWidgets } from '@framework/Frames/Widgets'
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import MessageModal from '@framework/Modals/MessageModal'
import { decryptData, EncryptedProjectStringFormatter, LockedContent, LockedIcon, useCryptoKey } from '../Meros.Project/Cryptography'
import { useAPI } from '@framework/Hooks'
import {
  MeetingProtocolEntity, MeetingProtocolOperation, MilestoneEntity, ProtocolTemplateEntity, ProtocolEmailRecipientsModel, ProtocolExcelImportModel,
  ProtocolMessage, ProtocolPointEntity, ProtocolPointOperation, PushConfluenceEmbedded,
  DomainRoleProtocolMixin,
  ProjectProtocolOperation,
  MeetingTypeEntity,
  ProtocolPointTypeEntity
} from './Meros.Protocol'
import { CustomerEntity } from '../Meros.Project/Customers/Meros.Project.Customers'
import { AccessLevel, MemberEntity, ExternalMemberEntity, IDomainMember, MissingMembersModel, ProjectEntity } from '../Meros.Project/Meros.Project'
import { DomainRoleOptions, ProjectClient } from '../Meros.Project/ProjectClient'
import HtmlViewer from '../Meros.Project/Templates/HtmlViewer'
import { DateTime } from 'luxon'

import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import ChangeEncryptionPassModal from './Templates/ChangeEncryptionPassModal'
import { BigValueClient } from '../../Framework/Extensions/Signum.UserQueries/BigValueClient'
import ProtocolCustomMessage, { ActiveProtocolCounter } from './Templates/ProtocolCustomMessage'
import MilestoneCustomMessage, { ActiveMilestoneCounter } from './Templates/MilestoneCustomMessage'

export namespace ProtocolClient {
  
  export function start(options: { routes: RouteObject[] }): void { 
  
    ChangeLogClient.registerChangeLogModule("Meros.Protocol", () => import("./Changelog"));
    
    Navigator.addSettings(new EntitySettings(PushConfluenceEmbedded, t => import('./Templates/PushConfluence')));
  
  
    Navigator.addSettings(new EntitySettings(MeetingTypeEntity, undefined, { allowWrapEntityLink: true }));
    Navigator.addSettings(new EntitySettings(ProtocolPointTypeEntity, undefined, { allowWrapEntityLink: true }));
  
    Navigator.addSettings(new EntitySettings(MeetingProtocolEntity, a => import('./Templates/MeetingProtocol'), {
      modalSize: "xl", allowWrapEntityLink: true, stickyHeader: true,
      onAssignServerChanges: (local: MeetingProtocolEntity, server: MeetingProtocolEntity) => {
        getMixin(local, CorruptMixin).corrupt = getMixin(server, CorruptMixin).corrupt;
        if (local.index == null)
          local.index = server.index;
      },
    }));
  
    Navigator.addSettings(new EntitySettings(ProtocolPointEntity, a => import('./Templates/ProtocolPoint'), {
      isCreable: "Always",
      onAssignServerChanges: (local: ProtocolPointEntity, server: ProtocolPointEntity) => {
        getMixin(local, CorruptMixin).corrupt = getMixin(server, CorruptMixin).corrupt;
        local.domain = server.domain;
        local.meetingType = server.meetingType;
        local.date = server.date;
      },
    }));
  
    Navigator.addSettings(new EntitySettings(ProtocolEmailRecipientsModel, t => import('./Templates/ProtocolEmailRecipientsModel'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(MilestoneEntity, m => import('./Templates/Milestone')));
    Navigator.addSettings(new EntitySettings(ProtocolExcelImportModel, m => import('./Templates/ProtocolExcelImport'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(ProtocolTemplateEntity, m => import('./Templates/ProtocolTemplate')));

    DomainRoleOptions.registerMixin(DomainRoleProtocolMixin, b => b.protocol, MeetingProtocolEntity.tryPropertyRoute(a => a.domain));

    Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.CreateMeetingProtocolFromProject, {
      isVisible: eoc => false,
    }));

    Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.FixIndexes, {
      isVisible: eoc => false,
    }));

    Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.ImportFromExcel, {
      isVisible: eoc => false,
    }));

    Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.SendEmail, {
      icon: "envelope",
      onClick: async eoc => {
        Navigator.view(ProtocolEmailRecipientsModel.New({ protocol: eoc.getLite() }))
          .then(m => {
            if (m && m.accessToken && (m.participants.length > 0 || m.stakeholders.length > 0)) {
              Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key, m)
                .then(() => Operations.notifySuccess());
            }})},
      contextual: {
        isVisible: () => false,
      },
      contextualFromMany: {
        isVisible: () => false,
      }
    }));
  
    Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.MigrateToAnotherProject, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        onClick: async coc => {
          var project = await getOtherProjectFromProtocol(coc.getValueFromSearchControl(MeetingProtocolEntity.token(mp => mp.domain)), true);
          if (project == null)
            return;
  
          var model = await getMissingMembers({ meetings: coc.context.lites, project: project });
          if (model == null)
            return;
  
          var e = await Operations.API.executeLite(coc.context.lites[0], coc.operationInfo.key, project, model);
          Operations.notifySuccess();
          Navigator.view(e);
        }
      },
      contextualFromMany: {
        isVisible: () => true,
        onClick: async coc => {
          var project = await getOtherProjectFromProtocol(coc.getValueFromSearchControl(MeetingProtocolEntity.token(mp => mp.domain)), true);
          if (project == null)
            return;
  
          var model = await getMissingMembers({ meetings: coc.context.lites, project: project });
          if (model == null)
            return;
  
          var report = await Operations.API.executeMultiple(coc.context.lites, coc.operationInfo.key, {}, project, model);
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
        }
      }
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.MigrateToAnotherProject, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        onClick: async coc => {
          var project = await getOtherProjectFromProtocol(coc.getValueFromSearchControl(ProtocolPointEntity.token(pr => pr.domain)), true);
          if (project == null)
            return;
  
          var model = await getMissingMembers({ points: coc.context.lites, project: project });
          if (model == null)
            return;
  
          var e = await Operations.API.executeLite(coc.context.lites[0], coc.operationInfo.key, project, model);
          Operations.notifySuccess();
          Navigator.view(e);
        }
      },
      contextualFromMany: {
        isVisible: () => true,
        onClick: async coc => {
          var project = await getOtherProjectFromProtocol(coc.getValueFromSearchControl(ProtocolPointEntity.token(pr => pr.domain)), true);
          if (project == null)
            return;
  
          var model = await getMissingMembers({ points: coc.context.lites, project: project });
          if (model == null)
            return;
  
          var report = await Operations.API.executeMultiple(coc.context.lites, coc.operationInfo.key, {} , project, model);
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
        }
      }
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.Watch, {
      hideOnCanExecute: true,
      icon: "eye",
      iconColor: "#2874A6"
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.Unwatch, {
      hideOnCanExecute: true,
      icon: "eye-slash",
      iconColor: "#A04000"
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.CreateNextFromProtocolPoint, {
      hideOnCanExecute: true,
      icon: "clone",
      iconColor: "#FF8F00"
    }));
  
    Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.Generate, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "gear"
    }));

    Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.CreateProtocolPointFromMeetingProtocol, {
      isVisible: () => false
    }));

    Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.Move, {
      isVisible: () => false
    }));
  
    onWidgets.push(ctx => {
  
      if (MeetingProtocolEntity.isInstance(ctx.ctx.value))
        return <HTMLEditorHelp />;
  
      return undefined;
    });
  
    Constructor.registerConstructor(MeetingProtocolEntity, async props => {
      var proj = props?.domain ?? await ProjectClient.getProject()
  
      if (proj == null)
        return undefined;
  
      var type = await selectProtocolType(proj);
  
      if (type == null)
        return undefined;

      var cus: Lite<CustomerEntity> | undefined = undefined;

      if (ProjectEntity.isLite(proj)) {

        var customers = await ProjectClient.getProjectCustomers(proj);
  
        cus = await SelectorModal.chooseLite(CustomerEntity, customers);
  
        if (cus == null && customers.length > 0)
          return;
      }

      var last = await Finder.fetchLites({
        queryName: MeetingProtocolEntity,
        filterOptions: [
          { token: MeetingProtocolEntity.token(mp => mp.domain), value: proj },
          { token: MeetingProtocolEntity.token(mp => mp.meetingType), value: type },
          {token: MeetingProtocolEntity.token(mp => mp.customer), value: cus},
        ]
      });
      var createFollowUp = last.length > 0;
      if (last.length > 0) {
        var btn  = await MessageModal.show({
          title: ProtocolMessage.ThereIsAMeetingProtocolWithThisTypeAndCustomer.niceToString(),
          message: ProtocolMessage.DoYouWantToCreateAFollowUpMeetingProtocol.niceToString(),
          buttons: 'yes_no'
        });
        createFollowUp = btn == 'yes';
      }
  
      return await Operations.API.constructFromLite(proj, MeetingProtocolOperation.CreateMeetingProtocolFromProject, createFollowUp, type, cus);
    });
  
    Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.CreateProtocolPointFromProject, {
      isVisible: eoc => false,
    }));
  
    Constructor.registerConstructor(ProtocolPointEntity, async props => {
      var proj = props?.domain ?? await ProjectClient.getProject();
  
      if (proj == null)
        return undefined;
  
      return await Operations.API.constructFromLite(proj, ProtocolPointOperation.CreateProtocolPointFromProject, props?.milestone);
    });
  
    Finder.addSettings({
      queryName: MeetingProtocolEntity,
      hiddenColumns: [
        { token: MeetingProtocolEntity.token(a => a.domain) }
      ],
      defaultFilters: [{
        groupOperation: "Or",
        pinned: { label: JavascriptMessage.search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: MeetingProtocolEntity.token(a => a.title), operation: "Contains" },
          { token: MeetingProtocolEntity.token(a => a.meetingType.name), operation: "Contains" },
          //{
          //  groupOperation: 'And',
          //  filters: [
          //    { token: MeetingProtocolEntity.token(a => a.project.EntityType), value: ProjectEntity.typeName },
          //    { token: MeetingProtocolEntity.token(a => a.project.entity).cast(ProjectEntity).append(p => p.name), operation: "Contains" },
          //  ]
          //},          
          { token: MeetingProtocolEntity.token(a => a.customer?.entity?.internalName), operation: "Contains" },
        ]
      },
        {
          token: ProtocolPointEntity.token(a => a.domain),
          pinned: { active: "WhenHasValue", column: 2 },
        }],
    });
  
    
    Finder.registerPropertyFormatter(ProtocolPointEntity.tryPropertyRoute(a => a.meetingProtocol), new Finder.CellFormatter((a, ctx) => !a ? undefined :
      <EntityLink lite={a} onNavigated={ctx.refresh} extraProps={{ initiallyFocused : ProtocolPointEntity.isLite(ctx.row.entity) ? ctx.row.entity : undefined}} />, false));
  
    Finder.registerPropertyFormatter(ProtocolPointEntity.tryPropertyRoute(a => a.description),
      new Finder.CellFormatter((val, ctx) => <ShowFormattedDescription data={val} ctx={ctx} />, true));
  
    Finder.registerPropertyFormatter(MeetingProtocolEntity.tryPropertyRoute(a => a.agenda[0].element.description),
      new Finder.CellFormatter((val, ctx) => <ShowFormattedDescription data={val} ctx={ctx} width={200} />, true));
  
    Finder.registerPropertyFormatter(ProtocolPointEntity.tryPropertyRoute(a => a.responsible),
      new Finder.CellFormatter((val, ctx) => <ShowResponsible data={val} ctx={ctx } />, true));
  
    Finder.addSettings({
      queryName: ProtocolPointEntity,
      hiddenColumns: [
        { token: ProtocolPointEntity.token(a => a.domain) },
        { token: ProtocolPointEntity.token(a => a.entity.isAll) }
      ],
      formatters: {
        "AgendaDescription": new Finder.CellFormatter((val, ctx) => <ShowFormattedDescription data={val} ctx={ctx} width={200} />, true)
      },
      defaultFilters: getProtocolPointDefaultFilters(true),
      simpleFilterBuilder: sfbc => {
        var model = ProtocolPointFilter.extract(sfbc.initialFilterOptions);
        if (!model)
          return undefined;
        else
          return <ProtocolPointFilter ctx={TypeContext.root(model)} onChange={sfbc.search} scl={sfbc.searchControl!} />
      }
    });

    Operations.addSettings(new EntityOperationSettings(ProjectProtocolOperation.ChangeEncryptionPassword, {
      isVisible: eoc => false,
      onClick: eoc => {
        return ChangeEncryptionPassModal.show(eoc.getLite())
          .then(entityPack => {
            Operations.notifySuccess();
          });
      }
    }));

    BigValueClient.registerCustomBigValue(ProjectEntity, "TotalActiveProtocol", {
      customValue: p => <ActiveProtocolCounter project={p.entity!} completed={p.value} />,
      customMessage: p => <ProtocolCustomMessage project={p.entity!} />
    });
    BigValueClient.registerCustomBigValue(ProjectEntity, "TotalActiveMilestone", {
      customValue: p => <ActiveMilestoneCounter project={p.entity!} />,
      customMessage: p => <MilestoneCustomMessage project={p.entity!} />
    });
    ProjectClient.Options.GetProtocolAccess = p => {
  
      if (p.isNew)
        return Promise.resolve(AccessLevel.value("None"));
  
      var ti = MeetingProtocolEntity.tryTypeInfo();
      if (!ti)
        return Promise.resolve(AccessLevel.value("None"));
  
      if (ti.maxTypeAllowed == "Write")
        return Promise.resolve(AccessLevel.value("Write"));
  
      if (ti.maxTypeAllowed == "Read")
        return Promise.resolve(AccessLevel.value("Read"));
  
      return Finder.getResultTable({
        queryName: MemberEntity,
        filterOptions: [
          { token: MemberEntity.token(a => a.domain), value: p },
          { token: MemberEntity.token(a => a.user), value: AppContext.currentUser }
        ],
        columnOptions: [{ token: MemberEntity.token(a => a.entity.role?.entity).mixin(DomainRoleProtocolMixin).append(r => r.protocol) }],
        columnOptionsMode: "ReplaceAll"
      }).then(a => a.rows[0]?.columns[0] as AccessLevel ?? AccessLevel.value("None"));
    };
    
    Finder.registerPropertyFormatter(MilestoneEntity.tryPropertyRoute(m => m.description),
      new Finder.CellFormatter((val, ctx) => <HtmlViewer text={val} />, true));
  }
  
  export function selectProtocolType(proj: Lite<Entity>): Promise<Lite<MeetingTypeEntity> | undefined> {
    return Finder.fetchLites({
      queryName: MeetingTypeEntity,
      filterOptions: [{ token: MeetingTypeEntity.token(a => a.forProtocolPoint), value: false }]
    })
      .then(types => SelectorModal.chooseLite(MeetingTypeEntity, types, {
        buttonDisplay: lite => <span>{getToString(lite)} <SearchValue findOptions={{
          queryName: MeetingProtocolEntity,
          filterOptions: [
            { token: MeetingProtocolEntity.token(a => a.domain), value: proj },
            { token: MeetingProtocolEntity.token(a => a.meetingType), value: lite },
          ]
        }} /></span>
      }));
  }
  
  export function getProtocolPointDefaultFilters(showProject: boolean): FilterOption[] {
    return softCast<(FilterOption | boolean)[]>([
      {
        groupOperation: "Or",
        pinned: { label: () => ProtocolPointEntity.nicePropertyName(p => p.description), splitValue: true, active: "WhenHasValue", row:0, column: 0 },
        filters: [
          { token: "AgendaDescription", operation: "Contains" },
          { token: "Description", operation: "Contains" },
        ]
      },
      {
        token: ProtocolPointEntity.token(a => a.meetingType),
        pinned: { active: "WhenHasValue", row:0, column: 1 },
      },
      {
        token: ProtocolPointEntity.token(a => a.responsible),
        pinned: { active: "WhenHasValue", row: 0, column: 2 },
      },
      showProject && {
        token: ProtocolPointEntity.token(a => a.domain),
        pinned: { active: "WhenHasValue", row: 0, column: 3 },
      },
      {
        token: ProtocolPointEntity.token(a => a.date),
        operation: "GreaterThanOrEqual",
        pinned: { active: "WhenHasValue", column: 0, row: 1, label: () => ProtocolMessage.From.niceToString() },
      },
      {
        token: ProtocolPointEntity.token(a => a.date),
        operation: "LessThanOrEqual",
        pinned: { active: "WhenHasValue", column: 1, row: 1, label: () => ProtocolMessage.To.niceToString() },
      },
    ]).filter(a => a) as FilterOption[];
  }

  function getOtherProjectFromProtocol(sourceProject?: Lite<Entity> | undefined, onlyUnEncrypted?: boolean) {
    if (!sourceProject)
      return Promise.resolve();

    if (ProjectEntity.isLite(sourceProject))
      return Finder.find<ProjectEntity>({
        queryName: ProjectEntity,
        filterOptions: [
          { token: ProjectEntity.token(a => a.entity), operation: 'DistinctTo', value: sourceProject, frozen: true },
          !onlyUnEncrypted ? undefined : { token: ProjectEntity.token(a => a.entity.enableEncryption), operation: 'DistinctTo', value: true, frozen: true }
        ]
      });

    return Finder.find<ProjectEntity>({
      queryName: ProjectEntity,
      filterOptions: [
        { token: ProjectEntity.token(a => a.entity.enableEncryption), operation: 'DistinctTo', value: true, frozen: true }
      ]
    });
  }  

  export namespace Options {
    export let protocolPointTypeExtension: (pp: ProtocolPointEntity) => React.ReactElement | undefined;
  }

  export namespace API {
    export function getMissingMembers(request: MissingMemberRequest): Promise<MissingMembersModel> {
      return ajaxPost({ url: "/api/protocol/getMissingMembers" }, request);
    }
  
    export function getMeetingProtocolEmailRecipients(lite: Lite<MeetingProtocolEntity>): Promise<ProtocolEmailRecipientsModel> {
      return ajaxGet({ url: `/api/protocol/getMeetingProtocolEmailRecipients/${lite.id}` });
    }
  
    export function getProtocolEmailBody(model: ProtocolEmailRecipientsModel): Promise<string | null> {
      return ajaxPost({ url: `/api/protocol/getProtocolEmailBody` }, model);
    }
  
    export function downloadExcelTemplate(): void {
      ajaxGetRaw({ url: `/api/protocol/downloadExcelTemplate` })
        .then(response => saveFile(response));
    }
  
    export function getRangeEvents(request: RangeEventsRequest, signal: AbortSignal): Promise<ProjectClient.OutlookEvent[]> {
      return ajaxPost({ url: `/api/rangeEvents`, signal }, request);
    }

    export function changeProjectCryptoPass(changeCryptoPass: ChangeCryptoPass): Promise<EntityPack<ProjectEntity> | null> {
      return ajaxPost({ url: `/api/promt/changeProjectCryptoPass` }, changeCryptoPass);
    }
  }

  interface ChangeCryptoPass {
    project: Lite<ProjectEntity>;
    oldSecretKey: string;
    newSecretKey: string;
    meetingProtocols: Array<MeetingProtocolEntity>;
    protocolPoints: Array<ProtocolPointEntity>;
  }

  
  export async function getMissingMembers(request: MissingMemberRequest): Promise<MissingMembersModel | null> {
  
    var model = await API.getMissingMembers(request);
    if (model.members.length == 0 && model.externalMembers.length == 0)
      return model;
  
    var answer = await MessageModal.show({
      style: "warning",
      title: ProtocolMessage.MissedProjectMembers.niceToString(),
      message: <div>
        <p>{ProtocolMessage.ThereAreSomeMissedProjectMembersDoYouWantToAddThemToDestinationProject.niceToString()}</p>
        {model.members.length > 0 && <div><strong>{MemberEntity.nicePluralName()}</strong><ul>{model.members.map(pm => <li key={pm.element.id}>{getToString(pm.element)} {pm.element.id} </li>)} </ul> </div>}
        {model.externalMembers.length > 0 && <div><strong>{ExternalMemberEntity.nicePluralName()}</strong><ul>{model.externalMembers.map(epm => <li key={epm.element.id}> {getToString(epm.element)} {epm.element.id}</li>)} </ul> </div>}
      </div>,
      buttonContent: b => b == "yes" ? <span><FontAwesomeIcon aria-hidden={true} icon={"plus"} />&nbsp;{ProtocolMessage.AddMembers.niceToString()}</span> : undefined,
      buttons: "yes_cancel",
    });
  
    return answer == "yes" ? model! : null;
  }
  
  export function ShowResponsible(p: {
    data: Lite<IDomainMember>,
    ctx?: Finder.CellFormatterContext,
  }): React.JSX.Element {
    var token = ProtocolPointEntity.token(a => a.entity.isAll).token;
    var isAll = p.ctx?.row.columns[p.ctx.columns.indexOf(token)] as boolean;
    return (<div>{isAll ? ProtocolMessage.AllParticipants.niceToString() : getToString(p.data)}</div>);
  }
  
  
  export interface MissingMemberRequest {
    meetings?: Array<Lite<MeetingProtocolEntity>>;
    points?: Array<Lite<ProtocolPointEntity>>;
    project: Lite<ProjectEntity>;
  }
  
  export interface RangeEventsRequest {
    authToken: string;
    start: string;
    end: string;
  }

  export interface ProtocolConnection {
    key: string;
    connectionId: string;
    user: Lite<UserEntity>;
    locked: Lite<ProtocolPointEntity>[];
  }
}

export function ShowFormattedDescription(p: {
  data: any,
  ctx?: Finder.CellFormatterContext,
  project?: Lite<Entity>,
  htmlAttributes?: React.HTMLAttributes<HTMLDivElement>,
  width?: number,
}): React.JSX.Element | null {

  if (!p.data)
    return null;

  if (!p.ctx && !p.project)
    return null;

  var project = p.project === undefined ? p.ctx?.row.columns[p.ctx.columns.indexOf("Project")] as Lite<Entity> : p.project;

  var minW = p.width ?? 800;

  if (ProjectEntity.isLite(project))
    return <ShowEncryptedFormattedDescription data={p.data} ctx={p.ctx} project={p.project as Lite<ProjectEntity>} htmlAttributes={p.htmlAttributes} width={p.width} />

  return (<div style={{ minWidth: minW }}><HtmlViewer text={p.data} htmlAttributes={p.htmlAttributes} /></div>);
}

export function ShowEncryptedFormattedDescription(p: {
  data: any,
  ctx?: Finder.CellFormatterContext,
  project?: Lite<ProjectEntity>,
  htmlAttributes?: React.HTMLAttributes<HTMLDivElement>,
  width?: number,
}): React.JSX.Element | null {

  if (!p.data)
    return null;

  if (!p.ctx && !p.project)
    return null;

  var minW = p.width ?? 800;
  var project = p.project === undefined ? p.ctx?.row.columns[p.ctx.columns.indexOf("Project")] as Lite<ProjectEntity> : p.project;

  var cryptoKey = useCryptoKey(project, undefined);
  var decryptedData = useAPI(() => p.data == null || cryptoKey == null || cryptoKey == "Locked" ? Promise.resolve(null) : decryptData(cryptoKey, p.data, project), [p.data, cryptoKey]);

  if (cryptoKey === undefined || decryptedData === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  if (cryptoKey === null)
    return (<div style={{ minWidth: minW }}><HtmlViewer text={p.data} htmlAttributes={p.htmlAttributes} /></div>);

  if (cryptoKey == "Locked")
    return <LockedContent project={project} unlocked={false} />;

  return (<div style={{ display: 'flex', alignItems: "baseline", minWidth: minW }} >
    <LockedContent project={project} unlocked={true} />
    <HtmlViewer text={decryptedData!} htmlAttributes={p.htmlAttributes} />
  </div>);
}

export function EncryptedMilestone(p: { lite: Lite<MilestoneEntity> }): React.JSX.Element | null{
  var milestone = useAPI(() => !p.lite || p.lite.entity?.isNew ? Promise.resolve(null) : Finder.inDBMany(p.lite, {
    name: MilestoneEntity.token(e => e.name),
    date: MilestoneEntity.token(e => e.targetDate),
    isEncrypted: MilestoneEntity.token(e => e.domain.entity).cast(ProjectEntity).append(p => p.enableEncryption),
    project: MilestoneEntity.token(e => e.domain).cast(ProjectEntity),
  }), [p.lite]);

  var cryptoKey = useCryptoKey(milestone?.project, milestone?.isEncrypted);

  var decryptedData = useAPI(() => milestone == null || cryptoKey == null || cryptoKey == "Locked" ? Promise.resolve(null) : decryptData(cryptoKey, milestone.name, milestone.project), [milestone, cryptoKey]);

  if (milestone === undefined || cryptoKey === undefined || decryptedData === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  if (milestone == null)
    return null;

  var date = DateTime.fromISO(milestone.date!).toLocaleString();
  if (cryptoKey === null)
    return (<span >{milestone.name} {date}</span>);

  if (cryptoKey == "Locked")
    return <LockedIcon />;

  return (<span >{decryptedData} {date}</span>);
}

export function HTMLEditorHelp(p: { hideNewItem?: boolean }): React.JSX.Element {
  return (
    <OverlayTrigger
      placement={"auto"}
      overlay={
        <Popover>
          <div >
            <table className="table table-sm bg-light m-0">
              <tbody>
                {!p.hideNewItem && <tr>
                  <td className="text-cell">New item</td>
                  <td className="text-cell">Ctrl + Enter</td>
                </tr>}
                <tr>
                  <td className="text-cell">Bold</td>
                  <td className="text-cell">Ctrl + B</td>
                </tr>
                <tr>
                  <td className="text-cell">Italic</td>
                  <td className="text-cell">Ctrl + I</td>
                </tr>
                <tr>
                  <td className="text-cell">Underline</td>
                  <td className="text-cell">Ctrl + U</td>
                </tr>
                <tr>
                  <td className="text-cell">Unordered List</td>
                  <td className="text-cell">* + Space</td>
                </tr>
                <tr>
                  <td className="text-cell">Ordered List</td>
                  <td className="text-cell">1. + Space</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Popover>
      }>
      <span>
        <FontAwesomeIcon aria-hidden={true} icon={"circle-question"} />
      </span>
    </OverlayTrigger>
  );
}
