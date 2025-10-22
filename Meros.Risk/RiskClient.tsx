import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Lite } from '@framework/Signum.Entities'
import { EntityTableColumn, AutoLine, CheckboxLine } from '@framework/Lines';
import { ajaxGet, ajaxPost } from '@framework/Services'
import { ImportComponent } from '@framework/ImportComponent'
import { MilestoneRiskMixin, RiskEntity, RiskMeasureEmbedded, RiskOperation, RiskTemplateEntity, ProtocolRiskMixin, RiskCategoryEntity, RiskCategoryTableEntity, RiskLibraryEntity, DomainRoleRiskMixin, RiskType, RiskManagementEmbedded } from './Meros.Risk'
import { MeetingProtocolEntity, MilestoneEntity, ProtocolPointEntity } from '../Meros.Protocol/Meros.Protocol'
import { ProjectClient, DomainRoleOptions } from '../Meros.Project/ProjectClient'
import { MissingMembersModel, PortfolioEntity, ProgramEntity, ProjectEntity } from '../Meros.Project/Meros.Project'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { ProtocolPointTable } from '../Meros.Protocol/Templates/ProtocolPointTable'
import { DashboardClient } from '@extensions/Signum.Dashboard/DashboardClient'
import RisksCustomMessage, { ActiveRisksCounter } from './Templates/RisksCustomMessage'
import { BigValueClient } from '../../Framework/Extensions/Signum.UserQueries/BigValueClient'

export namespace RiskClient {
  
  export function start(options: { routes: RouteObject[] }): void {
    
    ChangeLogClient.registerChangeLogModule("Meros.Risk", () => import("./Changelog"));
  
    options.routes.push({ path: "/riskManagement/:domainKey", element: <ImportComponent onImport={() => import("./Templates/RiskManagementPage")} /> });
    Navigator.addSettings(new EntitySettings(RiskLibraryEntity, b => import('./Templates/RiskLibrary')));
    Navigator.addSettings(new EntitySettings(RiskEntity, b => import('./Templates/Risk'), { supportsAdditionalTabs: true, modalSize:'xl' }));
    Navigator.addSettings(new EntitySettings(RiskMeasureEmbedded, b => import('./Templates/RiskMeasure')));
  
    Navigator.addSettings(new EntitySettings(RiskCategoryTableEntity, b => import('./Templates/RiskCategoryTable')));
  
    Navigator.addSettings(new EntitySettings(RiskTemplateEntity, b => import('./Templates/RiskTemplate')));
    Navigator.addSettings(new EntitySettings(RiskManagementEmbedded, b => import('./Templates/RiskManagement')));
  
    Navigator.getSettings(MeetingProtocolEntity)?.overrideView(vr => {
      if (ProjectEntity.isLite(vr.ctx.value.domain))
        vr.replaceElement(e => e.type == ProtocolPointTable, () => true, et => {

          return [React.cloneElement(et, {
            ...(et.props as any),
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
      vr.insertAfterLine(m => m.targetDate, ctx => [<AutoLine ctx={ctx.subCtx(MilestoneRiskMixin).subCtx(m => m.addToRisk)} />]);
    });
    
    Navigator.getSettings(ProtocolPointEntity)?.overrideView(vr => {
      vr.insertAfterLine(pp => pp.print, ctx => [<CheckboxLine ctx={ctx.subCtx(ProtocolRiskMixin).subCtx(w => w.risk)} inlineCheckbox />]);
    });

    DashboardClient.Options.registerCustomPartRenderer(ProjectEntity, "RiskPart", () => import("./Dashboard/RiskPart"));
    DashboardClient.Options.registerCustomPartRenderer(PortfolioEntity, "RiskPart", () => import("./Dashboard/RiskPart"));
    DashboardClient.Options.registerCustomPartRenderer(ProgramEntity, "RiskPart", () => import("./Dashboard/RiskPart"));

    DomainRoleOptions.registerMixin(DomainRoleRiskMixin, b => b.risk, RiskEntity.tryPropertyRoute(a => a.domain));

    Constructor.registerConstructor(RiskEntity, async props => {

      var proj = props?.domain ?? await ProjectClient.getProject()
  
      if (proj == null)
        return undefined;
  
      return await Operations.API.constructFromLite(proj, RiskOperation.CreateRisk);
    }, {});

    Operations.addSettings(new EntityOperationSettings(RiskOperation.CreateRisk, {
      hideOnCanExecute: true
    }));

    Operations.addSettings(new EntityOperationSettings(RiskOperation.CreateRiskFromMilestone, {
      isVisible: () => false
    }));
  
    Operations.addSettings(new EntityOperationSettings(RiskOperation.CreateRiskFromProtocolPoint, {
      isVisible: () => false
    }));
  
    Operations.addSettings(new EntityOperationSettings(RiskOperation.CopyToAnotherProject, {
      isVisible: () => false,
      contextual: {
        isVisible: () => true,
        onClick: async coc => {
          var project = await ProjectClient.getOtherProject(coc.getValueFromSearchControl(RiskEntity.token(pr => pr.domain)));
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
          var project = await ProjectClient.getOtherProject(coc.getValueFromSearchControl(RiskEntity.token(pr => pr.domain)));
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

    Operations.addSettings(new EntityOperationSettings(RiskOperation.Escalate, {
      hideOnCanExecute: true,
      icon: 'arrow-up',
      color: 'secondary',
    }));

    Operations.addSettings(new EntityOperationSettings(RiskOperation.Deescalate, {
      hideOnCanExecute: true,
      icon: 'arrow-down',
      color: 'secondary',
    }));

    BigValueClient.registerCustomBigValue(ProjectEntity, "TotalActiveRisks", {
      customValue: p => <ActiveRisksCounter project={p.entity!} />,
      customMessage: p => <RisksCustomMessage project={p.entity!} />
    });
  }
  
  export namespace API {
    export function getRiskTemplate(riskId: string, onlyPercent: boolean): Promise<Lite<WordTemplateEntity> | null> {
      return ajaxGet({ url: `/api/risk/getRiskTemplate/${riskId}/${onlyPercent}`});
    }

    export function getRiskCategory(liteKey: string, riskType: RiskType, probability: number, impact: number): Promise<RiskCategoryEntity | null> {
      return ajaxGet({ url: `/api/risk/getRiskCategory/${riskType}/${liteKey}/${probability}/${impact}` });
    }

    export function getRiskCategoryTable(liteKey: string, riskType: RiskType): Promise<RiskCategoryTableEntity | null> {
      return ajaxGet({ url: `/api/risk/getRiskCategoryTable/${riskType}/${liteKey}` });
    }
  
    export function getRiskMissingMembers(request: RiskMissingMemberRequest): Promise<MissingMembersModel> {
      return ajaxPost({ url: "/api/risk/getRiskMissingMembers" }, request);
    }
  }
  
  export interface RiskMissingMemberRequest {
    risks?: Array<Lite<RiskEntity>>
    project: Lite<ProjectEntity>;
  }
}
