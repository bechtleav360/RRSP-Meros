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
import { classes, softCast } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import { EntityTableColumn, FindOptionsAutocompleteConfig, TypeContext, ValueLine } from '@framework/Lines';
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
import * as MeetingProtocol from '../Meros.Protocol/Templates/MeetingProtocol'

export function start(options: { routes: RouteObject[] }) {

  options.routes.push({ path: "/RiskManagement/:projectId?", element: <ImportComponent onImport={() => import("./Templates/RiskManagementPage")} /> });
  Navigator.addSettings(new EntitySettings(RiskLibraryEntity, b => import('./Templates/RiskLibrary')));
  Navigator.addSettings(new EntitySettings(ProjectRiskEntity, b => import('./Templates/ProjectRisk'), { supportsAdditionalTabs: true }));
  Navigator.addSettings(new EntitySettings(ProjectRiskMeasureEmbedded, b => import('./Templates/ProjectRiskMeasure')));

  Navigator.addSettings(new EntitySettings(RiskCategoryTableEntity, b => import('./Templates/RiskCategoryTable')));

  MeetingProtocol.Options.RiskColumn = {
    property: p => p.mixins(ProtocolRiskMixin).append(p => p.risk),
    template: (ectx) => <ValueLine ctx={ectx.subCtx(ProtocolRiskMixin).(p => p.risk)} />,
    headerHtmlAttributes: { style: { width: "5%" } },
  };


  // override milestone
  <ValueLine ctx={ctx.subCtx(m => m.addToRisk)} />

  // override protocol point
  <ValueLine ctx={ctx4.subCtx(w => w.risk)} inlineCheckbox />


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

}

export namespace API {
  export function getRiskTemplate(onlyPercent: boolean): Promise<Lite<WordTemplateEntity> | null> {
    return ajaxGet({ url: "/api/promt/getRiskTemplate/" + onlyPercent });
  }
}
