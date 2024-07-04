import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import * as AppContext from "@framework/AppContext"
import { Lite, JavascriptMessage, getToString, EntityPack, getMixin, CorruptMixin } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { EntityLink, FilterOption, SearchValue } from '@framework/Search';
import { classes, softCast } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import { FindOptionsAutocompleteConfig, TypeContext } from '@framework/Lines';
import { ColorCircle, IsoDocumentCell } from './Templates/IsoReport';
import { toAbsoluteUrl } from '@framework/AppContext';
import { OverlayTrigger } from 'react-bootstrap'
import { Popover } from 'react-bootstrap'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { onWidgets } from '@framework/Frames/Widgets'
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import MessageModal from '@framework/Modals/MessageModal'
import { ImportComponent } from '@framework/ImportComponent'
import { TypeaheadOptions } from '@framework/Components/Typeahead'
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig'
import { useAPI } from '@framework/Hooks'
import { CommunicationLetterEntity, CommunicationLetterOperation, DocumentQMCommentEntity, DocumentQMCriteriaEntity, DocumentQMEntity, DocumentQMOperation, DocumentTypeCriteriaEntity, ISODocumentEmbedded, ISODocumentSettingEntity, ISOReportEntity, ISOReportMessage, ISOReportOperation, ProjectIsoMixin } from './Meros.ISO'
import { ProjectEntity, ProjectMessage, ProjectState, StakeholderEmailRecipientsModel } from '../Meros.Project/Meros.Project'
import { ProjectClient } from '../Meros.Project/ProjectClient'
import HtmlViewer from '../Meros.Project/Templates/HtmlViewer'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'

export namespace ISOClient {
  
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.ISO", () => import("./Changelog"));
  
    Navigator.addSettings(new EntitySettings(ISOReportEntity, a => import('./Templates/IsoReport')));
    Navigator.addSettings(new EntitySettings(CommunicationLetterEntity, a => import('./Templates/CommunicationLetter')));
  
    Navigator.addSettings(new EntitySettings(DocumentQMEntity, t => import('./Templates/DocumentQM')));
    Navigator.addSettings(new EntitySettings(DocumentQMCriteriaEntity, t => import('./Templates/DocumentQMCriteria'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(DocumentTypeCriteriaEntity, t => import('./Templates/DocumentTypeCriteria'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(DocumentQMCommentEntity, t => import('./Templates/DocumentQMComment')));
    Navigator.addSettings(new EntitySettings(ISODocumentSettingEntity, t => import('./Templates/ISODocumentSetting')));
  
    Operations.addSettings(new EntityOperationSettings(DocumentQMOperation.CreateISODocuments, {
      isVisible: eoc => false,
    }));
  
    Constructor.registerConstructor(DocumentQMEntity, async props => {
      var proj = props?.project ?? await ProjectClient.getProject()
  
      if (proj == null)
        return undefined;
  
      return await Operations.API.constructFromLite(proj, DocumentQMOperation.CreateDocumentQMFromProject);
    });
  
    Finder.addSettings({
      queryName: DocumentQMEntity,
      defaultFilters: [
        {
          token: DocumentQMEntity.token(a => a.project),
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
  
    Operations.addSettings(new EntityOperationSettings(CommunicationLetterOperation.SendEmail, {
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
  
    Constructor.registerConstructor(CommunicationLetterEntity, async props => {
      var proj = props?.project ?? await ProjectClient.getProject()
  
      if (proj == null)
        return undefined;
  
      return await Operations.API.constructFromLite(proj, CommunicationLetterOperation.CreateCommunicationLetterFromProject);
    });
  
    Constructor.registerConstructor(ISOReportEntity, async props => {
      var proj = props?.project ?? await Finder.find<ProjectEntity>({
        queryName: ProjectEntity,
        includeDefaultFilters: false,
        filterOptions: [
          { token: ProjectEntity.token(a => a.entity).mixin(ProjectIsoMixin).append(p => p.iSO9001Settings).hasValue(), value: true, frozen: true
    },
          { token: ProjectEntity.token(a => a.entity).mixin(ProjectIsoMixin).append(p => p.iSO9001Settings?.iSO9001ProjectType), operation: 'IsIn', value: ["ISO9001UseSEF", "ISO9001UseBFP"], frozen: true },
          { token: ProjectEntity.token(a => a.state), value: ProjectState.value("Active"), pinned: { row: 1, column: 1, active: 'Checkbox_Checked', label: ProjectMessage.ActiveProjects.niceToString() } },
          { token: ProjectEntity.token(a => a.entity).expression("HasNotUpdatedIsoReport"), value: true, pinned: { row: 1, column: 3, active: 'Checkbox_Checked' } },
        ]
      });
  
      if (proj == null)
        return undefined;
  
      return await Operations.API.constructFromLite(proj, ISOReportOperation.CreateIsoReportFromProject);
    });
  
    Finder.formatRules.push({
      name: "IsoDocumentEmbedded",
      isApplicable: qt => qt.type.name == ISODocumentEmbedded.typeName,
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <IsoDocumentCell cell={cell as ISODocumentEmbedded} /> : undefined, false, "centered-cell");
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
  
  }
  
  export namespace API {
    export function exportDocumentQMToExcel(project: Lite<ProjectEntity>): void {
      ajaxPostRaw({ url: `/api/iso/exportDocumentQMToExcel` }, project)
        .then(response => saveFile(response));
    }
  }
}
