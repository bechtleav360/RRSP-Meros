import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Lite, JavascriptMessage } from '@framework/Signum.Entities'
import { ColorCircle, IsoDocumentCell } from './Templates/IsoReport';
import { toAbsoluteUrl } from '@framework/AppContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ajaxPostRaw, saveFile } from '@framework/Services'
import {
  CommunicationLetterEntity, CommunicationLetterOperation, DocumentQMCommentEntity, DocumentQMCriteriaEntity, DocumentQMEntity, DocumentQMOperation,
  DocumentTypeCriteriaEntity, DomainRoleIsoMixin, ISO9001SettingsEmbedded, ISODocumentEmbedded, ISODocumentSettingEntity, ISOReportEntity, ISOReportMessage, ISOReportOperation, OrderProjectIsoMixin,  
} from './Meros.ISO'
import { ProjectEntity, ProjectMessage, ProjectState, StakeholderEmailRecipientsModel } from '../Meros.Project/Meros.Project'
import { DomainRoleOptions, ProjectClient } from '../Meros.Project/ProjectClient'
import HtmlViewer from '../Meros.Project/Templates/HtmlViewer'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { OrderProjectEntity, OrderState } from '../Meros.Project/Orders/Meros.Project.Orders'
import { Tab } from 'react-bootstrap';
import OrderProjectIso from './Templates/OrderProjectIso'
import SelectorModal from '../../Framework/Signum/React/SelectorModal'
import { getTypeInfos, TypeInfo } from '@framework/Reflection'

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

    DomainRoleOptions.registerMixin(DomainRoleIsoMixin, b => b.iso, ISOReportEntity.propertyRouteAssert(a => a.orderProject?.entity?.projects[0]));
    DomainRoleOptions.registerMixin(DomainRoleIsoMixin, b => b.documentQM, DocumentQMEntity.propertyRouteAssert(a => a.source));

    Operations.addSettings(new EntityOperationSettings(DocumentQMOperation.CreateISODocuments, {
      isVisible: eoc => false,
    }));
  
    Navigator.getSettings(OrderProjectEntity)!.overrideView((rep) => {
      if (ISOReportEntity.tryTypeInfo() != null)
        rep.addTab("appTabs", <Tab eventKey="iso" title={OrderProjectEntity.mixinNicePropertyName(OrderProjectIsoMixin, p => p.iSO9001Settings)}>
          <OrderProjectIso ctx={rep.ctx.subCtx({ labelColumns: 4 })} />
      </Tab>);
    });

    Constructor.registerConstructor(DocumentQMEntity, async props => {
      var source = props?.source;
      var type: TypeInfo | undefined;
      if (!source) {
        type = await SelectorModal.chooseType(getTypeInfos(DocumentQMEntity.memberInfo(d => d.source).type));
        if (!type)
          return undefined;
        source = type.name == ProjectEntity.typeInfo().name ? await ProjectClient.getProject() : await ProjectClient.getOrderProject();
        if (source == null)
          return undefined;
      }      

      return ProjectEntity.isInstance(source) ? await Operations.API.constructFromLite(source, DocumentQMOperation.CreateDocumentQMFromProject) :
        await Operations.API.constructFromLite(source, DocumentQMOperation.CreateDocumentQMFromOrderProject);
    });

    if (OrderProjectEntity.tryTypeInfo() != null)
      Finder.addSettings({
        queryName: DocumentQMEntity,
        defaultFilters: [
          {
            token: DocumentQMEntity.token(a => a.source),
            pinned: { active: "Always", column: 0 },
          }
        ],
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
        if (!eoc.entity.orderProject)
          return;

        Navigator.view(StakeholderEmailRecipientsModel.New({ orderProject: eoc.entity.orderProject }))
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
      var order = props?.orderProject ?? await ProjectClient.getOrderProject()
  
      if (order == null)
        return undefined;
  
      return await Operations.API.constructFromLite(order, CommunicationLetterOperation.CreateCommunicationLetterFromOrderProject);
    });
  
    Constructor.registerConstructor(ISOReportEntity, async props => {
      var order = props?.orderProject ?? await Finder.find<OrderProjectEntity>({
        queryName: OrderProjectEntity,
        includeDefaultFilters: false,
        filterOptions: [
          { token: OrderProjectEntity.token(a => a.entity).mixin(OrderProjectIsoMixin).append(p => p.iSO9001Settings).hasValue(), value: true, frozen: true},
          { token: OrderProjectEntity.token(a => a.entity).mixin(OrderProjectIsoMixin).append(p => p.iSO9001Settings?.iSO9001ProjectType), value: "ISO9001UseSEF", frozen: true },
          { token: OrderProjectEntity.token(a => a.state), value: OrderState.value("Active"), pinned: { row: 1, column: 1, active: 'Checkbox_Checked', label: () => ProjectMessage.OnlyActive.niceToString() } },
          { token: OrderProjectEntity.token(a => a.entity).expression("HasNotUpdatedIsoReport"), value: true, pinned: { row: 1, column: 3, active: 'Checkbox_Checked' } },
        ]
      });
  
      if (order == null)
        return undefined;
  
      return await Operations.API.constructFromLite(order, ISOReportOperation.CreateISOReportFromOrderProject);
    });
  
    Finder.formatRules.push({
      name: "IsoDocumentEmbedded",
      isApplicable: qt => qt.type.name == ISODocumentEmbedded.typeName,
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <IsoDocumentCell cell={cell as ISODocumentEmbedded} /> : undefined, false, "centered-cell");
      }
    });
  
  
    Finder.registerPropertyFormatter(ISOReportEntity.tryPropertyRoute(a => a.iSODocuments), new Finder.CellFormatter((a, ctx) => !a ? undefined :
      <ColorCircle status={a} />, false));
  
    Finder.registerPropertyFormatter(ISOReportEntity.tryPropertyRoute(a => a.iSOFolder), new Finder.CellFormatter((a, ctx) => !a ? undefined :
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
          token: CommunicationLetterEntity.token(a => a.orderProject),
          pinned: { active: "WhenHasValue", column: 1 }
        }
      ]
    });
  
    Finder.registerPropertyFormatter(CommunicationLetterEntity.tryPropertyRoute(a => a.description), new Finder.CellFormatter(a => a && <div style={{ minWidth: "400px" }}><HtmlViewer text={a} /></div>, true));
  
  }
  
  export namespace API {
    export function exportDocumentQMToExcel(order: Lite<OrderProjectEntity>): void {
      ajaxPostRaw({ url: `/api/iso/exportDocumentQMToExcel` }, order)
        .then(response => saveFile(response));
    }
  }
}
