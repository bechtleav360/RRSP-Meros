import * as React from 'react'
import { RouteObject } from 'react-router'
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as Constructor from '@framework/Constructor'
import { EntityOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import * as AppContext from "@framework/AppContext"

import { Lite, JavascriptMessage, getToString, EntityPack, getMixin, CorruptMixin } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient'

import { EntityLink, FilterOption, SearchValue } from '@framework/Search';
import { CompanyEntity, ExternalProjectMemberEntity, IProjectMember, MissingMembersModel, ProjectEntity, ProjectMemberEntity, ProjectMessage, ProjectPositionEntity, ProjectState } from '../Working/Agile360.Working';
import {
  ConsumedCostStatisticsEmbedded, ConsumedTimeStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded,
  ProjectStatusReportEntity, ProjectStatusReportOperation, ProjectStatusReportTemplateEntity, MeetingProtocolEntity,
  MeetingProtocolOperation, ProtocolPointEntity, ProtocolPointOperation, ProtocolTypeEntity, ISOReportEntity,
  ISOReportOperation, ISODocumentEmbedded, ISOReportMessage, ProtocolMessage, StakeholderEntity, StakeholderLogEntity,
  ProtocolEmailRecipientsModel, CommunicationLetterEntity, CommunicationLetterOperation, StakeholderEmailRecipientsModel, RiskLibraryEntity, ProjectRiskEntity, ProjectRiskMeasureEmbedded, RiskCategoryTableEntity, ProjectRiskOperation, PlanningGroupEntity, ResourcePlanRequest, DayPlanEntity, DocumentQMEntity, DocumentQMCriteriaEntity, DocumentQMCommentEntity, DocumentQMOperation, ISODocumentSettingEntity, MilestoneEntity, ProtocolExcelImportModel, SkillGroupEntity, SkillSubGroupEntity, UserSkillEntity, RoadmapEntity, RoadmapTopicEntity, EventEntity, RoadmapMessage,
} from './Agile360.ProMT';
import { classes, softCast } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import ProtocolPointFilter from './Templates/ProtocolPointFilter';
import { FindOptionsAutocompleteConfig, TypeContext } from '@framework/Lines';
import { ColorCircle, ConsumedCostCell, ConsumedTimeCell, KeyIndicatorCell, OverallProgressCell } from './Templates/ProjectStatusReport';
import { CustomerEntity } from '../Billing/Agile360.Billing';
import { IsoDlocumentCell } from './Templates/IsoReport';
import { toAbsoluteUrl } from '@framework/AppContext';
import { HtmlViewer } from '../Working/Templates/TaskHtmlEditor'
import { OverlayTrigger } from 'react-bootstrap'
import { Popover } from 'react-bootstrap'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { onWidgets } from '@framework/Frames/Widgets'
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import MessageModal from '@framework/Modals/MessageModal'
import { ImportComponent } from '@framework/ImportComponent'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'
import { TypeaheadOptions } from '@framework/Components/Typeahead'
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig'
import { getAccessToken, getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/AzureAD/AzureAD'
import { decryptData, LockedContent, useCryptoKey } from './Cryptography'
import { useAPI } from '@framework/Hooks'

export function start(options: { routes: RouteObject[] }) {

  options.routes.push({ path: "/StakeholderManagement/:projectId?", element: <ImportComponent onImport={() => import("./Templates/StakeholderManagementPage")} /> });
  options.routes.push({ path: "/RiskManagement/:projectId?", element: <ImportComponent onImport={() => import("./Templates/RiskManagementPage")} /> });
  options.routes.push({ path: "/ResourcePlanning", element: <ImportComponent onImport={() => import("./Templates/ResourcePlanningPage")} /> });
  options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Templates/SkillMatrixPage")} /> });
  options.routes.push({ path: "/WorkLoad", element: <ImportComponent onImport={() => import("./Templates/WorkLoadPage")} /> });
  options.routes.push({ path: "/roadmap/:roadmapId?", element: <ImportComponent onImport={() => import("./Templates/RoadmapPage")} /> });

  Navigator.addSettings(new EntitySettings(PushConfluenceEmbedded, t => import('./Templates/PushConfluence')));

  Navigator.addSettings(new EntitySettings(PlanningGroupEntity, a => import('./Templates/PlanningGroup')));

  Navigator.addSettings(new EntitySettings(RiskLibraryEntity, b => import('./Templates/RiskLibrary')));
  Navigator.addSettings(new EntitySettings(ProjectRiskEntity, b => import('./Templates/ProjectRisk'), { supportsAdditionalTabs: true }));
  Navigator.addSettings(new EntitySettings(ProjectRiskMeasureEmbedded, b => import('./Templates/ProjectRiskMeasure')));

  Navigator.addSettings(new EntitySettings(RiskCategoryTableEntity, b => import('./Templates/RiskCategoryTable')));

  Navigator.addSettings(new EntitySettings(ProtocolTypeEntity, undefined, { allowWrapEntityLink: true }));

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
      local.project = server.project;
      local.pointType = server.pointType;
      local.date = server.date;
    },
  }));

  Navigator.addSettings(new EntitySettings(ProjectMemberEntity, a => import('./Templates/ProjectMember')));
  Navigator.addSettings(new EntitySettings(ExternalProjectMemberEntity, a => import('./Templates/ExternalProjectMemeber')));

  Navigator.addSettings(new EntitySettings(ProjectPositionEntity, undefined, { autocompleteConstructor: "name" }));
  Navigator.addSettings(new EntitySettings(CompanyEntity, undefined, { autocompleteConstructor: "name" }));

  Navigator.addSettings(new EntitySettings(ProjectStatusReportEntity, a => import('./Templates/ProjectStatusReport'), { modalSize: "xl", stickyHeader: true }));
  Navigator.addSettings(new EntitySettings(ProjectStatusReportTemplateEntity, a => import('./Templates/ProjectStatusReportTemplate')));

  Navigator.addSettings(new EntitySettings(ISOReportEntity, a => import('./Templates/IsoReport')));
  Navigator.addSettings(new EntitySettings(StakeholderEntity, a => import('./Templates/Stakeholder')));
  Navigator.addSettings(new EntitySettings(StakeholderLogEntity, a => import('./Templates/StakeholderLog')));
  Navigator.addSettings(new EntitySettings(CommunicationLetterEntity, a => import('./Templates/CommunicationLetter')));
  Navigator.addSettings(new EntitySettings(ProtocolEmailRecipientsModel, t => import('./Templates/ProtocolEmailRecipientsModel'), { modalSize: "md" }));
  Navigator.addSettings(new EntitySettings(StakeholderEmailRecipientsModel, t => import('./Templates/StakeholderEmailRecipientsModel'), { modalSize: "md" }));

  Navigator.addSettings(new EntitySettings(DocumentQMEntity, t => import('./Templates/DocumentQM')));
  Navigator.addSettings(new EntitySettings(DocumentQMCriteriaEntity, t => import('./Templates/DocumentQMCriteria'), { modalSize: "md" }));
  Navigator.addSettings(new EntitySettings(DocumentQMCommentEntity, t => import('./Templates/DocumentQMComment')));
  Navigator.addSettings(new EntitySettings(ISODocumentSettingEntity, t => import('./Templates/ISODocumentSetting')));

  Navigator.addSettings(new EntitySettings(MilestoneEntity, m => import('./Templates/Milestone')));
  Navigator.addSettings(new EntitySettings(ProtocolExcelImportModel, m => import('./Templates/ProtocolExcelImport'), { modalSize: "md" }));

  Navigator.addSettings(new EntitySettings(SkillGroupEntity, m => import('./Templates/SkillGroup'), { modalSize: "md" }));
  Navigator.addSettings(new EntitySettings(SkillSubGroupEntity, m => import('./Templates/SkillSubGroup'), { modalSize: "md" }));
  Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Templates/UserSkill'), { modalSize: "xl" }));

  Navigator.addSettings(new EntitySettings(RoadmapEntity, m => import('./Templates/Roadmap')));
  Navigator.addSettings(new EntitySettings(RoadmapTopicEntity, m => import('./Templates/RoadmapTopic')));
  Navigator.addSettings(new EntitySettings(EventEntity, m => import('./Templates/Event')));

  Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.ChangeEncryptionPassword, {
    isVisible: eoc => false,
    onClick: eoc => {
      return ChangeEncryptionPassModal.show(eoc.getLite()).then(entityPack => {
        MessageModal.show({
          message: entityPack ? ProjectMessage.PasswordSuccessfullyChanged.niceToString() : ProjectMessage.AnErrorInChangePasswordProcessOccuredPleaseTryAgain.niceToString(),
          style: entityPack ? 'success' : 'error',
          title: ProjectMessage.ChangeEncryptionPassword.niceToString(),
          buttons: 'ok'
        }).then(a => entityPack);
      });
    }
  }));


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

  Constructor.registerConstructor(DocumentQMEntity, async props => {
    var proj = props?.project ?? await getProject()

    if (proj == null)
      return undefined;

    return await Operations.API.constructFromLite(proj, DocumentQMOperation.CreateDocumentQMFromProject);
  });

  Finder.addSettings({
    queryName: DocumentQMEntity,
    defaultFilters: [
    {
        token: ProtocolPointEntity.token(a => a.project),
        pinned: { active: "Always", column: 0 },
      }],
    extraButtons: scl => [scl.props.findOptions.filterOptions[0].value && {
      order: 6,
      button: <button className="btn btn-outline-success"
        onClick={e => {
          e.preventDefault();
          API.exportDocumentQMToExcel(scl.props.findOptions.filterOptions[0].value);
        }}>
        <FontAwesomeIcon icon="download" /> Download Excel
      </button>
    }]

  });


  Constructor.registerConstructor(ProjectRiskEntity, async props => {
    var proj = props?.project ?? await getProject()

    if (proj == null)
      return undefined;

    return await Operations.API.constructFromLite(proj, ProjectRiskOperation.CreateProjectRiskFromProject);
  });

  Operations.addSettings(new Operations.EntityOperationSettings(ProjectRiskOperation.CreateRiskFromMilestone, {
    isVisible: () => false
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(ProjectRiskOperation.CreateRiskFromProtocolPoint, {
    isVisible: () => false
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(ProjectRiskOperation.CopyToAnotherProject, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: async coc => {
        var project = await getOtherProject(coc.getValueFromSearchControl(ProjectRiskEntity.token(pr => pr.project)));
        if (project == null)
          return;

        var model = await getMissingMembers({ risks: coc.context.lites, project: project });
        if (model == null)
          return;

        await Operations.API.constructFromLite(coc.context.lites[0], coc.operationInfo.key, project, model);
        Operations.notifySuccess();
        Navigator.view(project);
      }
    },
    contextualFromMany: {
      isVisible: () => true,
      onClick: async coc => {
        var project = await getOtherProject(coc.getValueFromSearchControl(ProjectRiskEntity.token(pr => pr.project)));
        if (project == null)
          return;

        var model = await getMissingMembers({ risks: coc.context.lites, project: project });
        if (model == null)
          return;

        var report = await Operations.API.constructFromMultiple(coc.context.lites, coc.operationInfo.key, {}, project, model);
        coc.context.markRows(report.errors);
        Operations.notifySuccess();
        Navigator.view(project);
      }
    }
  }));

  Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.CreateMeetingProtocolFromProject, {
    isVisible: eoc => false,
  }));

  Operations.addSettings(new EntityOperationSettings(MeetingProtocolOperation.AutoSave, {
    isVisible: eoc => false,
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(MeetingProtocolOperation.SendEmail, {
    icon: "envelope",
    onClick: async eoc => {
      Navigator.view(ProtocolEmailRecipientsModel.New({ protocol: eoc.getLite() }))
        .then(m => {
          if (m && m.accessToken && (m.participants.length > 0 || m.stakeholders.length > 0)) {
            Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, m)
              .then(() => Operations.notifySuccess());
          }})},
    contextual: {
      isVisible: () => false,
    },
    contextualFromMany: {
      isVisible: () => false,
    }
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(MeetingProtocolOperation.MigrateToAnotherProject, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: async coc => {
        var project = await getOtherProject(coc.getValueFromSearchControl(MeetingProtocolEntity.token(mp => mp.project)), true);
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
        var project = await getOtherProject(coc.getValueFromSearchControl(MeetingProtocolEntity.token(mp => mp.project)), true);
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

  Operations.addSettings(new Operations.EntityOperationSettings(ProtocolPointOperation.MigrateToAnotherProject, {
    isVisible: () => false,
    contextual: {
      isVisible: () => true,
      onClick: async coc => {
        var project = await getOtherProject(coc.getValueFromSearchControl(ProtocolPointEntity.token(pr => pr.project)), true);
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
        var project = await getOtherProject(coc.getValueFromSearchControl(ProtocolPointEntity.token(pr => pr.project)), true);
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

  Operations.addSettings(new Operations.EntityOperationSettings(CommunicationLetterOperation.SendEmail, {
    icon: "envelope",
    onClick: async eoc => {
      Navigator.view(StakeholderEmailRecipientsModel.New({ project: eoc.entity.project }))
        .then(m => {
          if (m && m.accessToken && m.stakeholders.length > 0) {
            Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, m)
              .then(() => Operations.notifySuccess());
          }
        })
    },
    contextual: {
      isVisible: () => false,
    },
    contextualFromMany: {
      isVisible: () => false,
    }
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(ProjectStatusReportOperation.SendEmail, {
    icon: "envelope",
    onClick: async eoc => {
      Navigator.view(StakeholderEmailRecipientsModel.New({ project: eoc.entity.project }))
        .then(m => {
          if (m && m.accessToken && m.stakeholders.length > 0) {
            Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, m)
              .then(() => Operations.notifySuccess());
          }
        })
    },
    contextual: {
      isVisible: () => false,
    },
    contextualFromMany: {
      isVisible: () => false,
    }
  }));

  Operations.addSettings(new EntityOperationSettings(ProjectStatusReportOperation.Generate, {
    hideOnCanExecute: false,
    color: "warning",
    icon: "gear"
  }));

  onWidgets.push(ctx => {

    if (MeetingProtocolEntity.isInstance(ctx.ctx.value))
      return <HTMLEditorHelp />;

    return undefined;
  });

  Constructor.registerConstructor(MeetingProtocolEntity, async props => {
    var proj = props?.project ?? await getProject()

    if (proj == null)
      return undefined;

    var type = await selectProtocolType(proj);

    if (type == null)
      return undefined;

    var customers = await getProjectCustomers(proj);

    var cus = await SelectorModal.chooseLite(CustomerEntity, customers);

    if (cus == null && customers.length > 0)
      return;

    return await Operations.API.constructFromLite(proj, MeetingProtocolOperation.CreateMeetingProtocolFromProject, type, cus);
  });

  Constructor.registerConstructor(ProjectStatusReportEntity, async props => {
    var proj = props?.project ?? await getProject()

    if (proj == null)
      return undefined;

    var customers = await getProjectCustomers(proj);

    var cus = await SelectorModal.chooseLite(CustomerEntity, customers);

    if (cus == null && customers.length > 0)
      return;

    return await Operations.API.constructFromLite(proj, ProjectStatusReportOperation.NewStatusReportFromProject, cus);
  });

  Constructor.registerConstructor(CommunicationLetterEntity, async props => {
    var proj = props?.project ?? await getProject()

    if (proj == null)
      return undefined;

    return await Operations.API.constructFromLite(proj, CommunicationLetterOperation.CreateCommunicationLetterFromProject);
  });

  Constructor.registerConstructor(ISOReportEntity, async props => {
    var proj = props?.project ?? await Finder.find<ProjectEntity>({
      queryName: ProjectEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: ProjectEntity.token(a => a.entity.iSO9001Settings).hasValue(), value: true, frozen: true },
        { token: ProjectEntity.token(a => a.entity.iSO9001Settings?.iSO9001ProjectType), operation: 'DistinctTo', value: "NoISO9001Project", frozen: true },
        { token: ProjectEntity.token(a => a.state), value: ProjectState.value("Active"), pinned: { row: 1, column: 1, active: 'Checkbox_Checked', label: ProjectMessage.ActiveProjects.niceToString() } },
        { token: ProjectEntity.token(a => a.entity).expression("HasNotUpdatedIsoReport"), value: true, pinned: { row: 1, column: 3, active: 'Checkbox_Checked' } },
      ]
    });

    if (proj == null)
      return undefined;

    return await Operations.API.constructFromLite(proj, ISOReportOperation.CreateIsoReportFromProject);
  });

  Operations.addSettings(new EntityOperationSettings(ProtocolPointOperation.CreateProtocolPointFromProject, {
    isVisible: eoc => false,
  }));

  Constructor.registerConstructor(ProtocolPointEntity, async props => {
    var proj = props?.project ?? await getProject();

    if (proj == null)
      return undefined;

    return await Operations.API.constructFromLite(proj, ProtocolPointOperation.CreateProtocolPointFromProject, props?.milestone);
  });

  Finder.addSettings({
    queryName: MeetingProtocolEntity,
    hiddenColumns: [
      { token: MeetingProtocolEntity.token(a => a.project.entity!.encryptMeetingProtocols) },
      { token: MeetingProtocolEntity.token(a => a.project) }
    ],
    defaultFilters: [{
      groupOperation: "Or",
      pinned: { label: JavascriptMessage.search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
      filters: [
        { token: MeetingProtocolEntity.token(a => a.title), operation: "Contains" },
        { token: MeetingProtocolEntity.token(a => a.type.name), operation: "Contains" },
        { token: MeetingProtocolEntity.token(a => a.project.entity?.name), operation: "Contains" },
        { token: MeetingProtocolEntity.token(a => a.customer?.entity?.internalName), operation: "Contains" },
      ]
    },
      {
        token: ProtocolPointEntity.token(a => a.project),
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
      { token: ProtocolPointEntity.token(a => a.project.entity!.encryptMeetingProtocols) },
      { token: ProtocolPointEntity.token(a => a.project) },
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

  Finder.formatRules.push({
    name: "ProjectProgressStatusEmbedded",
    isApplicable: qt => qt.type.name == ProjectProgressStatusEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <KeyIndicatorCell cell={cell as ProjectProgressStatusEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.formatRules.push({
    name: "ProjectOverallProgressEmbedded",
    isApplicable: qt => qt.type.name == ProjectOverallProgressEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <OverallProgressCell cell={cell as ProjectOverallProgressEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.formatRules.push({
    name: "ConsumedTimeStatisticsEmbedded",
    isApplicable: qt => qt.type.name == ConsumedTimeStatisticsEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <ConsumedTimeCell cell={cell as ConsumedTimeStatisticsEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.formatRules.push({
    name: "ConsumedCostStatisticsEmbedded",
    isApplicable: qt => qt.type.name == ConsumedCostStatisticsEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <ConsumedCostCell cell={cell as ConsumedCostStatisticsEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.formatRules.push({
    name: "IsoDocumentEmbedded",
    isApplicable: qt => qt.type.name == ISODocumentEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <IsoDlocumentCell cell={cell as ISODocumentEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.registerPropertyFormatter(ISOReportEntity.tryPropertyRoute(a => a.isoDocuments), new Finder.CellFormatter((a, ctx) => !a ? undefined :
    <ColorCircle status={a} />, false));

  Finder.registerPropertyFormatter(ISOReportEntity.tryPropertyRoute(a => a.isoFolder), new Finder.CellFormatter((a, ctx) => !a ? undefined :
    <ColorCircle status={a} />, false));

  Finder.registerPropertyFormatter(ISOReportEntity.tryPropertyRoute(a => a.fileLocationLink), new Finder.CellFormatter((a, ctx) => !a ? undefined :
    <a href={toAbsoluteUrl(a)}>{ISOReportMessage.OpenFileLocation.niceToString()}</a>, false));

  Finder.addSettings({
    queryName: CommunicationLetterEntity,
    defaultFilters: [
      {
        groupOperation: "Or",
        pinned: { label: JavascriptMessage.search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
        filters: [
          { token: CommunicationLetterEntity.token(a => a.title), operation: "Contains" },
          { token: CommunicationLetterEntity.token(a => a.description), operation: "Contains" },
        ]
      },
      {
        token: CommunicationLetterEntity.token(a => a.project),
        pinned: { active: "WhenHasValue", column: 1 }
      }
    ]
  });

  Finder.registerPropertyFormatter(CommunicationLetterEntity.tryPropertyRoute(a => a.description), new Finder.CellFormatter(a => a && <div style={{ minWidth: "400px" }}><HtmlViewer text={a} /></div>, true));

  Finder.addSettings({
    queryName: RoadmapEntity,
    formatters: {
      "RoadmapChart": new Finder.CellFormatter((val, ctx) => val && <a href="#" onClick={e => AppContext.pushOrOpenInTab(`/roadmap/${val}`, e)}>{RoadmapMessage.RoadmapChart.niceToString()} </a>, true)
    },
  });
}

export function syncOutlookEvents() {

  if (getMsalAccount() == null) {
    console.log("No MSAL account. Sync Outlook vacations skipped");
    return null;
  }

  getAccessToken()
    .then(at => API.syncOutlookVacations(at))
    .then(message => {
      console.log(message);
    });
}

export function selectProtocolType(proj: Lite<ProjectEntity>) {
  return Finder.fetchLites({
    queryName: ProtocolTypeEntity,
    filterOptions: [{ token: ProtocolTypeEntity.token(a => a.forProtocolPoint), value: false }]
  })
    .then(types => SelectorModal.chooseLite(ProtocolTypeEntity, types, {
      buttonDisplay: lite => <span>{getToString(lite)} <SearchValue findOptions={{
        queryName: MeetingProtocolEntity,
        filterOptions: [
          { token: MeetingProtocolEntity.token(a => a.project), value: proj },
          { token: MeetingProtocolEntity.token(a => a.type), value: lite },
        ]
      }} /></span>
    }));
}

export function getProtocolPointDefaultFilters(showProject: boolean): FilterOption[] {
  return softCast<(FilterOption | boolean)[]>([
    {
      groupOperation: "Or",
      pinned: { label: "Description", splitValue: true, active: "WhenHasValue", column: 0 },
      filters: [
        { token: "AgendaDescription", operation: "Contains" },
        { token: "Description", operation: "Contains" },
      ]
    },
    {
      token: ProtocolPointEntity.token(a => a.pointType),
      pinned: { active: "WhenHasValue", column: 1 },
    },
    {
      token: ProtocolPointEntity.token(a => a.responsible),
      pinned: { active: "WhenHasValue", column: 2 },
    },
    showProject && {
      token: ProtocolPointEntity.token(a => a.project),
      pinned: { active: "WhenHasValue", column: 3 },
    },
    {
      token: ProtocolPointEntity.token(a => a.date),
      operation: "GreaterThanOrEqual",
      pinned: { active: "WhenHasValue", column: 0, row: 1, label: "From" },
    },
    {
      token: ProtocolPointEntity.token(a => a.date),
      operation: "LessThanOrEqual",
      pinned: { active: "WhenHasValue", column: 1, row: 2, label: "To" },
    },
  ]).filter(a => a) as FilterOption[];
}

function getOtherProject(sourceProject?: Lite<ProjectEntity> | undefined, onlyUnEncrypted?: boolean) {
  if (!sourceProject)
    return Promise.resolve();

  return Finder.find<ProjectEntity>({
    queryName: ProjectEntity,
    filterOptions: [
      { token: ProjectEntity.token(a => a.entity), operation: 'DistinctTo', value: sourceProject, frozen: true },
      !onlyUnEncrypted ? undefined : { token: ProjectEntity.token(a => a.entity.encryptMeetingProtocols), operation: 'DistinctTo', value: true, frozen: true }
    ]
  });
}

export function getUserAbbreviation(firstName: string, lastName: string) {

  var firstName = firstName.trim().toUpperCase().substring(0, 1);
  var lastName = lastName.trim().toUpperCase().substring(0, 2);

  return firstName + lastName;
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
export function HTMLEditorHelp(p: { hideNewItem?: boolean }) {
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
        <FontAwesomeIcon icon={"circle-question"} />
      </span>
    </OverlayTrigger>
  );
}

export namespace API {
  export function getMissingMembers(request: MissingMemberRequest): Promise<MissingMembersModel> {
    return ajaxPost({ url: "/api/promt/getMissingMembers" }, request);
  }

  export function getMeetingProtocolEmailRecipients(lite: Lite<MeetingProtocolEntity>): Promise<ProtocolEmailRecipientsModel> {
    return ajaxGet({ url: `/api/promt/getMeetingProtocolEmailRecipients/${lite.id}` });
  }

  export function getStakeholderEmailRecipients(lite: Lite<ProjectEntity>): Promise<StakeholderEmailRecipientsModel> {
    return ajaxGet({ url: `/api/promt/getStakeholderEmailRecipients/${lite.id}` });
  }

  export function getRiskTemplate(onlyPercent: boolean): Promise<Lite<WordTemplateEntity> | null> {
    return ajaxGet({ url: "/api/promt/getRiskTemplate/" + onlyPercent });
  }

  export function getContactListTemplate(): Promise<Lite<WordTemplateEntity> | null> {
    return ajaxGet({ url: "/api/promt/getContactListTemplate/"});
  }

  export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    return ajaxPost({ url: "/api/promt/usersPlans" }, model);
  }

  export function savePlans(request: SavePlanRequest): Promise<void> {
    return ajaxPost({ url: "/api/promt/savePlans" }, request);
  }

  export function exportPlansToExcel(request: SavePlanRequest) {
    ajaxPostRaw({ url: "/api/promt/exportPlansToExcel" }, request)
      .then(response => saveFile(response));
  }

  export function syncOutlookVacations(token: string): Promise<string | null> {
    return ajaxPost({ url: `/api/promt/syncOutlookVacations` }, token);
  }

  export function validateProjectSecret(projectSecret: ProjectSecret): Promise<boolean> {
    return ajaxPost({ url: `/api/promt/validateProjectSecret` }, projectSecret);
  }

  export function changeProjectCryptoPass(changeCryptoPass: ChangeCryptoPass): Promise<EntityPack<ProjectEntity> | null> {
    return ajaxPost({ url: `/api/promt/changeProjectCryptoPass` }, changeCryptoPass);
  }

  export function exportDocumentQMToExcel(project: Lite<ProjectEntity>) {
    ajaxPostRaw({ url: `/api/promt/exportDocumentQMToExcel`}, project)
      .then(response => saveFile(response));
  }

  export function importProtocolFromExcel(model: ProtocolExcelImportModel): Promise<MeetingProtocolEntity | null> {
    return ajaxPost({ url: `/api/promt/importProtocolFromExcel` }, model);
  }

  export function downloadExcelTemplate() {
    ajaxGetRaw({ url: `/api/promt/downloadExcelTemplate` })
      .then(response => saveFile(response));
  }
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
      {model.members.length > 0 && <div><strong>{ProjectMemberEntity.nicePluralName()}</strong><ul>{model.members.map(pm => <li key={pm.rowId}> {getToString(pm.element)} </li>)} </ul> </div>}
      {model.externalMembers.length > 0 && <div><strong>{ExternalProjectMemberEntity.nicePluralName()}</strong><ul>{model.externalMembers.map(epm => <li key={epm.rowId}> {getToString(epm.element)} </li>)} </ul> </div>}
    </div>,
    buttonContent: b => b == "yes" ? <span><FontAwesomeIcon icon={"plus"} />&nbsp;{ProtocolMessage.AddMembers.niceToString()}</span> : undefined,
    buttons: "yes_cancel",
  });

  return answer == "yes" ? model! : null;
}

export function ShowResponsible(p: {
  data: Lite<IProjectMember>,
  ctx?: Finder.CellFormatterContext,
}) {
  var token = ProtocolPointEntity.token(a => a.entity.isAll).token;
  var isAll = p.ctx?.row.columns[p.ctx.columns.indexOf(token)] as boolean;
  return (<div>{isAll ? ProtocolMessage.AllParticipants.niceToString() : getToString(p.data)}</div>);
}

export function ShowFormattedDescription(p: {
  data: any,
  ctx?: Finder.CellFormatterContext,
  project?: Lite<ProjectEntity>,
  isEncrypted?: boolean,
  htmlAttributes?: React.HTMLAttributes<HTMLDivElement>,
  width?: number,
}) {

  if (!p.data)
    return null;

  if (!p.ctx && !p.project && !p.isEncrypted)
    return null;

  var minW = p.width ?? 800;
  var token = MeetingProtocolEntity.token(a => a.project.entity!.encryptMeetingProtocols).token;
  var isEncrypted = p.isEncrypted === undefined ? p.ctx?.row.columns[p.ctx.columns.indexOf(token)] as boolean : p.isEncrypted;

  if (!isEncrypted)
    return (<div style={{ minWidth: minW }}><HtmlViewer text={p.data} htmlAttributes={p.htmlAttributes} /></div>);

  var project = p.project === undefined ? p.ctx?.row.columns[p.ctx.columns.indexOf("Project")] as Lite<ProjectEntity> : p.project;
  var cryptoKey = useCryptoKey(project);
  var decryptedData = useAPI(() => p.data == null || cryptoKey == null ? Promise.resolve(null) : decryptData(cryptoKey, p.data), [p.data, cryptoKey]);

  if (cryptoKey === null)
    return <LockedContent project={project} unlocked={false} />;

  if (cryptoKey === undefined || decryptedData === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (<div style={{ display: 'flex', alignItems: "baseline", minWidth: minW }} >
    <LockedContent project={project} unlocked={true} />
    <HtmlViewer text={decryptedData!} htmlAttributes={p.htmlAttributes} />
  </div>);
}

export function stripHtml(html: string) {
  let tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}

export interface MissingMemberRequest {
  meetings?: Array<Lite<MeetingProtocolEntity>>;
  points?: Array<Lite<ProtocolPointEntity>>;
  risks?: Array<Lite<ProjectRiskEntity>>
  project: Lite<ProjectEntity>;
}

interface SavePlanRequest {
  model: ResourcePlanRequest;
  plans: Array<DayPlanEntity>;
}

interface ProjectSecret {
  project: Lite<ProjectEntity>;
  secretKey: string;
}

interface ChangeCryptoPass {
  project: Lite<ProjectEntity>;
  oldSecretKey: string;
  newSecretKey: string;
  meetingProtocols: Array<MeetingProtocolEntity>;
  protocolPoints: Array<ProtocolPointEntity>;
}
