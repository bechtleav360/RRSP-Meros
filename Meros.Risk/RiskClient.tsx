import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Lite, newMListElement } from '@framework/Signum.Entities'
import { EntityTableColumn, AutoLine, CheckboxLine, FontAwesomeIcon } from '@framework/Lines';
import { ajaxGet, ajaxPost } from '@framework/Services'
import { ImportComponent } from '@framework/ImportComponent'
import { MilestoneRiskMixin, RiskEntity, RiskMeasureEmbedded, RiskOperation, RiskTemplateEntity, ProtocolRiskMixin, RiskCategoryEntity, RiskCategoryTableEntity, RiskLibraryEntity, RiskType, RiskManagementEmbedded } from './Meros.Risk'
import { MeetingProtocolEntity, MilestoneEntity, ProtocolPointEntity } from '../Meros.Protocol/Meros.Protocol'
import { ProjectClient } from '../Meros.Project/ProjectClient'
import { MissingMembersModel, ProjectEntity } from '../Meros.Project/Meros.Project'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { ProtocolPointTable } from '../Meros.Protocol/Templates/ProtocolPointTable'
import { DashboardClient } from '@extensions/Signum.Dashboard/DashboardClient'
import RisksCustomMessage, { ActiveRisksCounter } from './Templates/RisksCustomMessage'
import { BigValueClient } from '../../Framework/Extensions/Signum.UserQueries/BigValueClient'
import { PortfolioEntity } from '../Meros.Project/Portfolio/Meros.Project.Portfolio'
import { ProgramEntity } from '../Meros.Project/Program/Meros.Project.Program'
import { StatusReportClient } from '../Meros.StatusReport/StatusReportClient'
import { RiskOrIssueEmbedded, StatusReportMessage } from '../Meros.StatusReport/Meros.StatusReport'
import { Finder } from '../../Framework/Signum/React/Finder'
import { LinkButton } from '../../Framework/Signum/React/Basics/LinkButton'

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
      vr.replaceElement(ProtocolPointTable, () => true, et => {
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

    StatusReportClient.Options.RiskLink = ctx => ctx.readOnly ? null : <LinkButton className="ms-2" href="#"
      title={StatusReportMessage.ImportFromRisks.niceToString()}
      onClick={async e => {
        e.preventDefault();
        var riskLites = await Finder.findMany({
          queryName: RiskEntity,
          filterOptions: [
            { token: RiskEntity.token(pr => pr.domain), value: ctx.value.domain, frozen: true },
            { token: RiskEntity.token(pr => pr.type), operation: 'DistinctTo', value: RiskType.value('Chance'), frozen: true },
          ]
        });
        if (riskLites == null)
          return;

        var risks = await Finder.getResultTable({
          queryName: RiskEntity,
          filterOptions: [{ token: RiskEntity.token(pr => pr.entity), operation: 'IsIn', value: riskLites }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: RiskEntity.token(pr => pr.entity.riskDescription) },
            { token: RiskEntity.token(pr => pr.entity).expression("MeasureDescription") },
            { token: RiskEntity.token(pr => pr.entity.probability)},
            { token: RiskEntity.token(pr => pr.entity.impact) },
            { token: RiskEntity.token(pr => pr.entity.type) },
          ],
        });

        if (risks == null)
          return;

        risks.rows.map(r => ctx.value.topRisksAndIssues.push(newMListElement(RiskOrIssueEmbedded.New({
          riskOrIssue: (r.columns[0] as string)?.etc(150),
          mitigationMeasure: r.columns[1] ? (r.columns[1] as string)?.etc(150) : null!,
          probability: r.columns[2],
          impact: r.columns[3],
          type: r.columns[4] == RiskType.value('Risk') ? 'Risk' : 'Issue',
        }))));

        ctx.frame!.frameComponent.forceUpdate();
      }}
      style={{ color: "gray" }}>
      <FontAwesomeIcon icon="magnifying-glass" />
    </LinkButton>;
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
