import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationContext, EntityOperationSettings } from '@framework/Operations'
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries'
import SelectorModal from '@framework/SelectorModal';
import { AutoLine, CheckboxLine, TypeContext } from '@framework/Lines';
import { ConsumedCostStatisticsEmbedded, ConsumedTimeStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded, StatusReportEntity, ProjectStatusReportMessage, StatusReportOperation, StatusReportTemplateEntity, SpecialUserQueryPermission, UserQueryMixin, DomainRoleStatusReportMixin } from './Meros.StatusReport'
import { ProjectEntity, ProgressType, StakeholderEmailRecipientsModel, ProgramEntity, PortfolioEntity, IDomainEntity, MemberEntity, DomainParentEntity, AccessLevel, DomainRoleEntity } from '../Meros.Project/Meros.Project'
import { CustomerEntity } from '../Meros.Project/Customers/Meros.Project.Customers'
import { ProjectClient } from '../Meros.Project/ProjectClient'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { MeetingProtocolEntity } from '../Meros.Protocol/Meros.Protocol'
import { OperationButton } from '@framework/Operations/EntityOperations'
import { isPermissionAuthorized }from '@framework/AppContext'
import { toNumberFormat } from '@framework/Reflection'
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import StackedProgressBar from '../Meros.Project/Templates/StackedProgressBar';
import ProgressBar from '../../Framework/Signum/React/Components/ProgressBar'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Lite, liteKey, toLite } from '../../Framework/Signum/React/Signum.Entities'
import { ajaxGet } from '@framework/Services'
import { QueryString } from '@framework/QueryString'
import { DomainRoleOptions } from '../Meros.Project/ProjectClient'
import { AuthAdminClient } from '../../Framework/Extensions/Signum.Authorization/AuthAdminClient'
import { AuthClient } from '../../Framework/Extensions/Signum.Authorization/AuthClient'

export namespace StatusReportClient {  
  export let HasBilling: boolean;

  export async function hasDirectStatusReportAccess(domain: Lite<IDomainEntity>): Promise<boolean> {
    var count = await Finder.getQueryValue(MemberEntity, [
      { token: MemberEntity.token(a => a.user), value: AuthClient.currentUser() },
      { token: MemberEntity.token(a => a.domain), value: domain },
      {
        token: MemberEntity.token(a => a.entity.role).mixin(DomainRoleStatusReportMixin).append(a => a.statusReport), operation: "DistinctTo", value: AccessLevel.value("None")
      },
    ]);

    return count >= 1;
  }

  export function start(options: { routes: RouteObject[], hasBilling: boolean }): void {
    HasBilling = options.hasBilling;

    ChangeLogClient.registerChangeLogModule("Meros.ProjectStatusReport", () => import("./Changelog"));

    
    Navigator.addSettings(new EntitySettings(StatusReportEntity, async a => {
      if (ProgramEntity.isLite(a.domain) || PortfolioEntity.isLite(a.domain)) {
        if (StatusReportEntity.typeInfo().minTypeAllowed != "None" || await hasDirectStatusReportAccess(a.domain))
          return import('./Templates/CombinedStatusReport');
      }

      return import('../Meros.StatusReport/Templates/StatusReport');
    }, { modalSize: "xl", stickyHeader: true }));

    Navigator.addSettings(new EntitySettings(StatusReportTemplateEntity, a => import('./Templates/StatusReportTemplate')));

    DomainRoleOptions.registerMixin(DomainRoleStatusReportMixin, b => b.statusReport, StatusReportEntity.tryPropertyRoute(a => a.domain));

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
        <CheckboxLine ctx={ctx.subCtx(DomainRoleStatusReportMixin).subCtx(drm => drm.alertForNewChildStatusReport)} inlineCheckbox />,
      ]);
    });

    Navigator.getSettings(MeetingProtocolEntity)!.overrideView((rep) => {
      
      var eocAddProjectStatusReport = EntityOperationContext.fromTypeContext(rep.ctx, StatusReportOperation.AddStatusReport);
      if (ProjectEntity.isLite(rep.ctx.value.domain) && eocAddProjectStatusReport && !rep.ctx.readOnly)
        rep.insertAfterLine(mp => mp.attachments, ctx => [
          <OperationButton eoc={eocAddProjectStatusReport} size={"sm"} ></OperationButton>,
        ]);
    });
  
    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.SendEmail, {
      icon: "envelope",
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
  
    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.AddStatusReport, {
      icon: "plus",
      isVisible: () => false,
      onClick: async eoc => {
        Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key)
          .then(pack => pack && eoc.frame.onReload(pack));
      },
    }));
  
    Operations.addSettings(new EntityOperationSettings(StatusReportOperation.Generate, {
      hideOnCanExecute: false,
      color: "warning",
      icon: "gear"
    }));

    Constructor.registerConstructor(StatusReportEntity, async props => {
      var domain = props?.domain ?? await ProjectClient.getProject();

      if (domain == null)
        return undefined;
      if (ProjectEntity.isLite(domain)) {
        var customers = await ProjectClient.getProjectCustomers(domain);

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
    export let MilestoneLink: (ctx: TypeContext<StatusReportEntity>) => React.ReactElement | null | undefined;
    export let NextActivitiesLink: (ctx: TypeContext<StatusReportEntity>) => React.ReactElement | null | undefined;
    export let PendingDecsisionLink: (ctx: TypeContext<StatusReportEntity>) => React.ReactElement | null | undefined;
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
            {p.cell.comment || ProjectStatusReportMessage.NoComment.niceToString()}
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
            {p.cell.comment || <span className="text-muted">{ProjectStatusReportMessage.NoComment.niceToString()}</span>}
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

