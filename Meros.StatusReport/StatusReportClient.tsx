import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationContext, EntityOperationSettings } from '@framework/Operations'
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries'
import SelectorModal from '@framework/SelectorModal';
import { AutoLine, CheckboxLine, TypeContext } from '@framework/Lines';
import { ConsumedCostStatisticsEmbedded, ConsumedTimeStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded, StatusReportEntity, StatusReportMessage, StatusReportOperation, StatusReportTemplateEntity, SpecialUserQueryPermission, UserQueryMixin, DomainRoleStatusReportMixin } from './Meros.StatusReport'
import { ProjectEntity, ProgressType, StakeholderEmailRecipientsModel, IDomainEntity, DomainRoleEntity } from '../Meros.Project/Meros.Project'
import { CustomerEntity } from '../Meros.Project/Customers/Meros.Project.Customers'
import { ProjectClient } from '../Meros.Project/ProjectClient'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { MeetingProtocolEntity } from '../Meros.Protocol/Meros.Protocol'
import { OperationButton } from '@framework/Operations/EntityOperations'
import { isPermissionAuthorized }from '@framework/AppContext'
import { getTypeInfo, getTypeInfos, toNumberFormat } from '@framework/Reflection'
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import StackedProgressBar from '../Meros.Project/Templates/StackedProgressBar';
import ProgressBar from '@framework/Components/ProgressBar'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Lite, getToString, liteKey, toLite } from '@framework/Signum.Entities'
import { ajaxGet, ajaxPostRaw, saveFile } from '@framework/Services'
import { QueryString } from '@framework/QueryString'
import { typeAllowedInDomain } from '@framework/Reflection'
import { LinkButton } from '@framework/Basics/LinkButton'
import MessageModal from '@framework/Modals/MessageModal'
import { SearchControl } from '@framework/Search'
import StatusReport from '../Meros.StatusReport/Templates/StatusReport'
import OrderProject from '../Meros.Project/Orders/Templates/OrderProject'
import { OrderProjectEntity } from '../Meros.Project/Orders/Meros.Project.Orders'
import { PortfolioEntity } from '../Meros.Project/Portfolio/Meros.Project.Portfolio'
import { ProgramEntity } from '../Meros.Project/Program/Meros.Project.Program'

export namespace StatusReportClient {  
  export let HasBilling: boolean;

  export function start(options: { routes: RouteObject[], hasBilling: boolean }): void {
    HasBilling = options.hasBilling;

    ChangeLogClient.registerChangeLogModule("Meros.ProjectStatusReport", () => import("./Changelog"));
    
    Navigator.addSettings(new EntitySettings(StatusReportEntity, async a => {
      if (ProgramEntity.isLite(a.domain) || PortfolioEntity.isLite(a.domain)) {
        if (typeAllowedInDomain(StatusReportEntity, a.domain))
          return import('./Templates/CombinedStatusReport');
      }

      return import('../Meros.StatusReport/Templates/StatusReport');
    }, {
      modalSize: "xl",
      stickyHeader: true,
    }));

    Navigator.addSettings(new EntitySettings(StatusReportTemplateEntity, a => import('./Templates/StatusReportTemplate')));

    Navigator.getSettings(UserQueryEntity)!.overrideView((rep) => {
      rep.insertAfterLine(u => u.includeDefaultFilters, ctx => [
        <AutoLine ctx={ctx.subCtx(UserQueryMixin).subCtx(uqm => uqm.specialUserQuery)}
          readOnly={ctx.readOnly || !isPermissionAuthorized(SpecialUserQueryPermission.ChangeSpecialUserQuery)} />,
      ]);
    });

    Navigator.getSettings(DomainRoleEntity)!.overrideView((rep) => {
      if (rep.ctx.value.level == 'Project')
        return;
      rep.insertAfterLine(dr => dr.onlyFor, ctx => [
        <CheckboxLine ctx={ctx.subCtx(DomainRoleStatusReportMixin).subCtx(drm => drm.alertForNewChildStatusReport)} />,
      ]);
    });

    Navigator.getSettings(MeetingProtocolEntity)!.overrideView((rep) => {
      
      var eocAddProjectStatusReport = EntityOperationContext.fromTypeContext(rep.ctx, StatusReportOperation.AddStatusReport);
      if (ProjectEntity.isLite(rep.ctx.value.domain) && eocAddProjectStatusReport && !rep.ctx.readOnly)
        rep.insertAfterLine(mp => mp.attachments, ctx => [
          <OperationButton eoc={eocAddProjectStatusReport} size={"sm"} ></OperationButton>,
        ]);
    });
  

  
    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.AddStatusReport, {
      icon: "plus",
      isVisible: () => false,
      onClick: async eoc => {
        Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key)
          .then(pack => pack && eoc.frame.onReload(pack));
      },
    }));
    
    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.ExportToExcel, {
      icon: "file-excel",
      hideOnCanExecute: false,
      onClick: async eoc => {
        const resp = await ajaxPostRaw({ url: `/api/statusReport/exportToExcel` }, eoc.getLite());
        saveFile(resp);
      },
      contextual: {
        icon: "file-excel",
        text: () => StatusReportMessage.ExportToExcel.niceToString(),
        onClick: async eoc => {
          const resp = await ajaxPostRaw({ url: `/api/statusReport/exportToExcel` }, eoc.getLite());
          saveFile(resp);
        },
      },
      contextualFromMany: {
        icon: "file-zipper",
        color: "success",
        text: () => StatusReportMessage.ExportToExcel.niceToString() + '(ZIP)',
        onClick: async coc => {
          const resp = await ajaxPostRaw({ url: `/api/statusReport/exportToExcelZip` }, coc.context.lites!);
          saveFile(resp);
        },
      },
    }));

    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.GenerateFile, {
      hideOnCanExecute: false,
      order: 2,
      color: "warning",
      icon: "gear"
    }));

    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.SendEmail, {
      icon: "envelope",
      order: 3,
      onClick: async eoc => {
        Navigator.view(StakeholderEmailRecipientsModel.New({ domain: eoc.entity.domain }))
          .then(m => {
            if (m && m.accessToken && m.stakeholders.length > 0) {
              Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key, m)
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

    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.Delete, {
      order: 4,
    }));

    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.RecalculateTimeAndCost, {
      isVisible: e => OrderProjectEntity.tryTypeInfo() != null,
    }));

    Constructor.registerConstructor(StatusReportEntity, async props => {
      var domain = props?.domain;
      if (!domain) {
        var type = await SelectorModal.chooseType([
          getTypeInfo(PortfolioEntity),
          getTypeInfo(ProgramEntity),
          getTypeInfo(ProjectEntity)
        ], { title: StatusReportEntity.nicePropertyName(a => a.domain) });
        if (type == null)
          return undefined;

        domain = await Finder.find<IDomainEntity>({ queryName: type }, { title: StatusReportEntity.nicePropertyName(a => a.domain), searchControlProps: { create: false } });
        if (domain == null)
          return undefined;
      }

      if (StatusReportTemplateEntity.tryPropertyRoute(a => a.customer) && getTypeInfos(StatusReportTemplateEntity.propertyRouteAssert(a => a.customer).typeReference()!).length > 0) {
        var customers = await ProjectClient.getProjectCustomers(domain as Lite<ProjectEntity>);

        var cus = await SelectorModal.chooseLite(CustomerEntity, customers);

        if (cus == null && customers.length > 0)
          return;

        return await Operations.API.constructFromLite(domain, StatusReportOperation.NewStatusReport, cus);
      }
      else
        return await Operations.API.constructFromLite(domain, StatusReportOperation.NewStatusReport);
    });

    Finder.formatRules.push({
      name: "DomainInfoProgress",
      isApplicable: qt => qt.propertyRoute == "(StatusReport).OverallProgress.Progress",
      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          const percentage = Math.round(cell * 100);
          return cell ? <div className="progress" style={{ height: 18, width: 150 }} title={percentage.toString()}>
            <div className="progress-bar" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} style={{
              fontSize: 12,
              width: `${percentage}%`,
              backgroundColor: cell < 0 ? 'red' : cell > 100 ? 'purple' : '#2266ff'
            }}>{percentage > 30 ? `${percentage}%` : null}</div>{percentage <= 30 ? <div style={{ marginLeft: 5 }}>{`${percentage}%`}</div> : null}
          </div> : undefined
        }, false, "centered-cell");
      }
    });

    Finder.formatRules.push({
      name: "ProgramStatusReportProjects",
      isApplicable: qt => qt.fullKey == "Entity.Projects" && qt.parent!.propertyRoute == '(StatusReport)',
      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          return cell ? <ProjectStatusReports lite={ctx.row.entity as Lite<StatusReportEntity>} count={cell} /> : undefined
        }, false, "centered-cell");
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
  
  }

  export namespace API {
    export function childProjectStatus(parent: Lite<IDomainEntity>, maxDate: string): Promise<ChildProjectStatusReport[] | undefined> {
      return ajaxGet({ url: `/api/childProjectStatus?` + QueryString.stringify({ parentDomainKey: liteKey(parent), maxDate }) });
    }
  }

  interface ChildProjectStatusReport {
    domain: Lite<ProjectEntity>;
    statusReport?: StatusReportEntity;
    maxReportDate?: string;
    maxReport?: Lite<StatusReportEntity>;
    isReportingChild: boolean;
  }

  export namespace Options {
    export let Goals: undefined | ((ctx: TypeContext<StatusReportEntity>) => React.ReactElement);
    export let RiskLink: (ctx: TypeContext<StatusReportEntity>) => React.ReactElement | null | undefined;
    export let NextActivitiesLink: (ctx: TypeContext<StatusReportEntity>) => React.ReactElement | null | undefined;
  }
}


export interface ColorCircleProps extends React.HTMLAttributes<HTMLDivElement> {
  status: ProgressType | undefined;
  inCombo?: boolean;
}

export function ColorCircle({ status, inCombo,   ...props }: ColorCircleProps): React.JSX.Element {

  return (<div className="rounded-circle"
    {...props}
    aria-label={status}
    style={{
      width: "20px",
      height: "20px",
      marginTop: inCombo ? "2px" : undefined,
      marginLeft: inCombo ? "auto" : undefined,
      marginRight: inCombo ? "auto" : undefined,
      backgroundColor: ProjectClient.getStatusColor(status),
      ...props.style
    }}
  />);

}

export function KeyIndicatorCell(p: { cell: ProjectProgressStatusEmbedded }): React.JSX.Element {
  return (
    <OverlayTrigger
      placement={"bottom-end"}
      overlay={
        <Tooltip >
          < div >
            {p.cell.comment || StatusReportMessage.NoComment.niceToString()}
          </div>
        </Tooltip>
      }>
      <div style={{ display: "inline-block", color: ProjectClient.getStatusColor(p.cell.status) }}><FontAwesomeIcon tabIndex={0} icon={p.cell.comment ? "circle-info" : "circle"} /></div>
    </OverlayTrigger>
  );
}

export function OverallProgressCell(p: { cell: ProjectOverallProgressEmbedded, showPercentage?: boolean }): React.JSX.Element {
  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip >
          <div tabIndex={0}>
            {p.cell.comment || <span className="text-muted">{StatusReportMessage.NoComment.niceToString()}</span>}
          </div>
        </Tooltip>
      }>
      <div tabIndex={0} style={{ display: "inline-flex", alignItems: "center" }}>
        <div style={{ color: ProjectClient.getStatusColor(p.cell.status), marginRight: "4px", display: "flex" }}><FontAwesomeIcon aria-hidden={true} icon="circle" /></div>
        <ProgressBar value={p.cell.progress} showPercentageInMessage={p.showPercentage ?? "P0"}
          containerHtmlAttributes={{ style: { width: "100px", height: "16px" } }}
          progressHtmlAttributes={{ style: { fontSize: "10px", backgroundColor: ProjectClient.getStatusColor(p.cell.status) } }}
        />
      </div>
    </OverlayTrigger>
  );
}

export function ConsumedTimeCell(p: { cell: ConsumedTimeStatisticsEmbedded }): React.JSX.Element {
  var numFormat = toNumberFormat("#,");

  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip style={{ "--bs-tooltip-max-width":  "unset"} as any} >
          <div style={{ whiteSpace: 'nowrap' }}>
            <table className="m-0">
              <tbody>
                <tr>
                  <td className="text-cell">{StatusReportEntity.nicePropertyName(a => a.consumedTime.maxTime)}</td>
                  <td className="numeric-cell">{p.cell.maxTime == null ? " - " : numFormat.format(p.cell.maxTime) + " hrs"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{StatusReportEntity.nicePropertyName(a => a.consumedTime.consumedTime)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.consumedTime) + " hrs"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{StatusReportEntity.nicePropertyName(a => a.consumedTime.billedTime)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.billedTime) + " hrs"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Tooltip>
      }>
      <div>
        <StackedProgressBar maxValue={p.cell.maxTime} values={[{ forgroundValue: p.cell.billedTime, backgroundValue: p.cell.consumedTime, color: "primary" }]} />
      </div>
    </OverlayTrigger>
  );
}

export function ConsumedCostCell(p: { cell: ConsumedCostStatisticsEmbedded }): React.JSX.Element {

  var numFormat = toNumberFormat("c");

  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip style={{ "--bs-tooltip-max-width":  "unset"} as any} >
          <div style={{ whiteSpace: 'nowrap' }}>
            <table className="m-0">
              <tbody>
                <tr>
                  <td className="text-cell">{StatusReportEntity.nicePropertyName(a => a.consumedCost!.maxCost)}</td>
                  <td className="numeric-cell">{p.cell.maxCost == null ? " - " : numFormat.format(p.cell.maxCost) + " €"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{StatusReportEntity.nicePropertyName(a => a.consumedCost!.consumedCost)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.consumedCost) + " €"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{StatusReportEntity.nicePropertyName(a => a.consumedCost!.billedCost)}</td>
                  <td className="numeric-cell">{numFormat.format(p.cell.billedCost) + " €"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Tooltip>
      }>
      <div>
        <StackedProgressBar maxValue={p.cell.maxCost} values={[{ forgroundValue: p.cell.billedCost, backgroundValue: p.cell.consumedCost, color: "success" }]} />
      </div>
    </OverlayTrigger>
  );
}

function ProjectStatusReports(p: { lite: Lite<StatusReportEntity>, count: number }) {
  
  return p.count > 0 ? <LinkButton title={StatusReportEntity.nicePropertyName(sr => sr.projectStatusReports)} onClick={e => {
    e.preventDefault();
    MessageModal.show({
      size: 'xl',
      title: StatusReportEntity.nicePropertyName(sr => sr.projectStatusReports),
      message: <SearchControl
        findOptions={{
          queryName: StatusReportEntity,
          filterOptions: [{ token: StatusReportEntity.token(sr => sr.entity), value: p.lite, frozen: true }],
          columnOptionsMode: 'ReplaceAll',
          columnOptions: [
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.comment) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.reportDate) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.overallProgress) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.budget) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.scope) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.timeLine) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.resources) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.risksAndIssues) },
            { token: StatusReportEntity.token(sr => sr.entity.projectStatusReports).element().append(sr => sr.projectStatusReport.entity?.dependencies) },
          ]
        }}
        hideFullScreenButton
        showHeader={false}
        showFooter={false}
        allowSelection={false}
      />,
      buttons: 'ok'
    });
  }}><FontAwesomeIcon icon='files' />
  </LinkButton> : null;
}
