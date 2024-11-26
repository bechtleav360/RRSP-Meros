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
import { EntityTableColumn, FindOptionsAutocompleteConfig, TypeContext, AutoLine, CheckboxLine } from '@framework/Lines';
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
import { MilestoneRiskMixin, ProjectRiskEntity, ProjectRiskMeasureEmbedded, ProjectRiskOperation, ProjectRiskTemplateEntity, ProtocolRiskMixin, RiskCategoryEntity, RiskCategoryTableEntity, RiskLibraryEntity } from './Meros.Risk'
import { MeetingProtocolEntity, MilestoneEntity, ProtocolModel, ProtocolPointEntity } from '../Meros.Protocol/Meros.Protocol'
import { ProjectClient } from '../Meros.Project/ProjectClient'
import { ProtocolClient } from '../Meros.Protocol/ProtocolClient'
import { MissingMembersModel, ProjectEntity } from '../Meros.Project/Meros.Project'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'
import { EntityTableProps } from '@framework/Lines/EntityTable'
import { getLambdaMembers } from '@framework/Reflection'
import ProtocolPoint from '../Meros.Protocol/Templates/ProtocolPoint'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { ProtocolPointTable } from '../Meros.Protocol/Templates/ProtocolPointTable'

export namespace RiskClient {
  
  export function start(options: { routes: RouteObject[] }): void {
    
    ChangeLogClient.registerChangeLogModule("Meros.Risk", () => import("./Changelog"));
  
    options.routes.push({ path: "/RiskManagement/:projectId?", element: <ImportComponent onImport={() => import("./Templates/RiskManagementPage")} /> });
    Navigator.addSettings(new EntitySettings(RiskLibraryEntity, b => import('./Templates/RiskLibrary')));
    Navigator.addSettings(new EntitySettings(ProjectRiskEntity, b => import('./Templates/ProjectRisk'), { supportsAdditionalTabs: true }));
    Navigator.addSettings(new EntitySettings(ProjectRiskMeasureEmbedded, b => import('./Templates/ProjectRiskMeasure')));
  
    Navigator.addSettings(new EntitySettings(RiskCategoryTableEntity, b => import('./Templates/RiskCategoryTable')));
  
    Navigator.addSettings(new EntitySettings(ProjectRiskTemplateEntity, b => import('./Templates/ProjectRiskTemplate')));
  
    Navigator.getSettings(MeetingProtocolEntity)?.overrideView(vr => {

      vr.replaceElement(e => e.type == ProtocolPointTable, et => {

        return [React.cloneElement(et, {
          ...et.props,
          extraColumns: [
            ({
              header: <span title={ProtocolPointEntity.mixinNicePropertyName(ProtocolRiskMixin, p => p.risk)}>{ProtocolPointEntity.mixinNicePropertyName(ProtocolRiskMixin, p => p.risk).firstUpper()[0]}</span>,
              template: (ectx) => <AutoLine ctx={ectx.subCtx(ProtocolRiskMixin).subCtx(p => p.risk)} />,
              headerHtmlAttributes: { style: { width: "2%" } },
            } satisfies EntityTableColumn<ProtocolPointEntity, unknown>)]
        })];
      });
    });
  
    Navigator.getSettings(MilestoneEntity)?.overrideView(vr => {
      vr.insertAfterLine(m => m.color, ctx => [<AutoLine ctx={ctx.subCtx(MilestoneRiskMixin).subCtx(m => m.addToRisk)} />]);
    });
    
    Navigator.getSettings(ProtocolPointEntity)?.overrideView(vr => {
      vr.insertAfterLine(pp => pp.print, ctx => [<CheckboxLine ctx={ctx.subCtx(ProtocolRiskMixin).subCtx(w => w.risk)} inlineCheckbox />]);
    });
  
    Constructor.registerConstructor(ProjectRiskEntity, async props => {
      var proj = props?.project ?? await ProjectClient.getProject()
  
      if (proj == null)
        return undefined;
  
      return await Operations.API.constructFromLite(proj, ProjectRiskOperation.CreateProjectRiskFromProject);
    });
  
    Operations.addSettings(new EntityOperationSettings(ProjectRiskOperation.CreateRiskFromMilestone, {
      isVisible: () => false
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProjectRiskOperation.CreateRiskFromProtocolPoint, {
      isVisible: () => false
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProjectRiskOperation.CopyToAnotherProject, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        onClick: async coc => {
          var project = await ProjectClient.getOtherProject(coc.getValueFromSearchControl(ProjectRiskEntity.token(pr => pr.project)));
          if (project == null)
            return;
  
          var model = await API.getRiskMissingMembers({ risks: coc.context.lites, project: project });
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
          var project = await ProjectClient.getOtherProject(coc.getValueFromSearchControl(ProjectRiskEntity.token(pr => pr.project)));
          if (project == null)
            return;
  
          var model = await API.getRiskMissingMembers({ risks: coc.context.lites, project: project });
          if (model == null)
            return;
  
          var report = await Operations.API.constructFromMultiple(coc.context.lites, coc.operationInfo.key, {}, project, model);
          coc.context.markRows(report.errors);
          Operations.notifySuccess();
          Navigator.view(project);
        }
      }
    }));

    Finder.addSettings({
      queryName: ProjectRiskEntity,
      defaultFilters: [
        {
          token: ProjectRiskEntity.token(r => r.type),
          pinned: { column: 0, active: "WhenHasValue" }
        }
      ]
    });  
  }
  
  export namespace API {
    export function getRiskTemplate(riskId: string, onlyPercent: boolean): Promise<Lite<WordTemplateEntity> | null> {
      return ajaxGet({ url: `/api/risk/getRiskTemplate/${riskId}/${onlyPercent}`});
    }
  
    export function getRiskCategory(projectId: string, probability: number, impact: number): Promise<RiskCategoryEntity | null> {
      return ajaxGet({ url: `/api/risk/getRiskCategory/${projectId}/${probability}/${impact}` });
    }
  
    export function getRiskMissingMembers(request: RiskMissingMemberRequest): Promise<MissingMembersModel> {
      return ajaxPost({ url: "/api/risk/getRiskMissingMembers" }, request);
    }
  }
  
  export interface RiskMissingMemberRequest {
    risks?: Array<Lite<ProjectRiskEntity>>
    project: Lite<ProjectEntity>;
  }
}
