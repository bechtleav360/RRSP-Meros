import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import {
  PlannedBudgetEntity, PlannedBudgetMessage, PlannedCapacityEntity, PortfolioEvaluationCriteriaEntity,
  PortfolioGlobalConfigurationEntity, PortfolioRelationshipEntity, PrioritizationMessage, ProjectInitiationMessage, InitiationRequestEntity,
  InitiationRequestOperation, ProjectPrioritizationEntity, ProjectPrioritizationOperation,
  PlanningRolePlannedCapacityMixin, PlannedCapacityLiteModel,
  DomainRolePortfolioExtMixin,
  ProgramBusinessCaseEntity,
  ProgramCharterEntity,
  InitiationRequestPropertyEntity,
  InitiationRequestQuery,
  InitiationRequestMessage,
  DomainResponsibilityEntity,
  DomainResponsibilityGroupEntity,
  MemberResponsibilityEntity, 
} from './Meros.PortfolioExt'
import { Finder } from '../../Framework/Signum/React/Finder';
import { getStatusColor } from '../Meros.StatusReport/StatusReportClient'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { DomainRolePortfolioMixin, IDomainEntity, PortfolioEntity, PortfolioQuery, ProgramEntity, ProgressType, ProjectEntity, ProjectPermission, ProjectPortfolioMixin } from '../Meros.Project/Meros.Project';
import { EntityOperationContext, EntityOperationSettings, Operations } from '../../Framework/Signum/React/Operations';
import { MeetingProtocolEntity, MilestoneEntity } from '../Meros.Protocol/Meros.Protocol';
import AutoLineModal from '../../Framework/Signum/React/AutoLineModal';
import { getTypeInfo, toNumberFormat } from '@framework/Reflection';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { classes } from '../../Framework/Signum/React/Globals';
import { Entity, getMixin, getToString, Lite, liteKey } from '@framework/Signum.Entities';
import { Constructor } from '../../Framework/Signum/React/Constructor';
import { ImportComponent } from '../../Framework/Signum/React/ImportComponent';
import { ajaxGet } from '../../Framework/Signum/React/Services';
import { TypeContext } from '@framework/TypeContext';
import { EntityLine } from '../../Framework/Signum/React/Lines';
import { DomainRoleOptions } from '../Meros.Project/ProjectClient';
import { SubsClient } from '@extensions/Signum.Toolbar/Subs/SubsClient';
import { LinkButton } from '../../Framework/Signum/React/Basics/LinkButton';
import SelectorModal from '@framework/SelectorModal';
import { PlanningRoleEntity } from '../Meros.PlanningProject/Base/Meros.PlanningProject.Base';
import { GoalEntity } from '../Meros.PlanningProject/PSC/Meros.PlanningProject.PSC';
import { PlanLevel, ProjectPlanEntity, ProjectWorkPackageEntity } from '../Meros.PlanningProject/WorkPackage/Meros.PlanningProject.WorkPackage';

export namespace PortfolioExtClient {

  export function start(options: { routes: RouteObject[] }): void {

    ChangeLogClient.registerChangeLogModule("Meros.Portfolio", () => import("./Changelog"));

    options.routes.push({ path: "/planOverview/:liteKey", element: <ImportComponent onImport={() => import("./Templates/PlanOverviewPage")} /> });
    options.routes.push({ path: "/domainOrganizationalChart/:domainKey", element: <ImportComponent onImport={() => import("./Templates/DomainOrganizationalChartPage")} /> });

    Navigator.addSettings(new EntitySettings(PortfolioGlobalConfigurationEntity, a => import('./Templates/PortfolioGlobalConfiguratio'), { isCreable: 'Never', modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(InitiationRequestEntity, a => import('./Templates/InitiationRequest'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(InitiationRequestPropertyEntity, a => import('./Templates/InitiationRequestProperty')));
    Navigator.addSettings(new EntitySettings(PortfolioEvaluationCriteriaEntity, a => import('./Templates/PortfolioEvaluationCriteria')));
    Navigator.addSettings(new EntitySettings(PlannedCapacityEntity, a => import('./Templates/PlannedCapacity')));
    Navigator.addSettings(new EntitySettings(PlannedBudgetEntity, a => import('./Templates/PlannedBudget')));
    Navigator.addSettings(new EntitySettings(PortfolioRelationshipEntity, a => import('./Templates/PortfolioRelationship')));
    Navigator.addSettings(new EntitySettings(ProjectPrioritizationEntity, a => import('./Templates/ProjectPrioritization')));
    Navigator.addSettings(new EntitySettings(ProgramBusinessCaseEntity, m => import('./Templates/ProgramBusinessCase')));
    Navigator.addSettings(new EntitySettings(ProgramCharterEntity, m => import('./Templates/ProgramCharter')));
    Navigator.addSettings(new EntitySettings(DomainResponsibilityEntity, m => import('./Templates/DomainResponsibility')));
    Navigator.addSettings(new EntitySettings(DomainResponsibilityGroupEntity, m => import('./Templates/DomainResponsibilityGroup')));
    Navigator.addSettings(new EntitySettings(MemberResponsibilityEntity, m => import('./Templates/MemberResponsibility')));

    Constructor.registerConstructor(InitiationRequestEntity, async props => {
      var from = props?.fromDomain;

      if (from == null) {
        const type = ProgramEntity.isLite(props?.parentDomain) ? getTypeInfo(ProjectEntity) :
          await SelectorModal.chooseType([
            getTypeInfo(ProgramEntity),
            getTypeInfo(ProjectEntity)
          ], { title: InitiationRequestEntity.nicePropertyName(a => a.fromDomain) });

        if (type == null)
          return undefined;

        from = await Finder.find<IDomainEntity>({ queryName: type }, { title: InitiationRequestEntity.nicePropertyName(a => a.fromDomain) });

        if (from == null)
          return undefined;
      }

      if (ProgramEntity.isLite(from))
        return Operations.API.constructFromLite(from, InitiationRequestOperation.CreateInitiationRequestFromProgram).then(e => { if (e) Object.assign(e.entity, props); return e; });
      else if (ProjectEntity.isLite(from))
        return Operations.API.constructFromLite(from, InitiationRequestOperation.CreateInitiationRequestFromProject).then(e => { if (e) Object.assign(e.entity, props); return e; });
      else
        throw new Error("Unexpected " + from.EntityType);
    });

    SubsClient.registerSub(ProgramEntity, ProgramBusinessCaseEntity, prog => {
      return Finder.fetchLites({
        queryName: ProgramBusinessCaseEntity,
        filterOptions: [{ token: ProgramBusinessCaseEntity.token(bc => bc.program), value: prog }]
      }).then(list => {
        var bc = list.singleOrNull();
        if (bc)
          return Navigator.API.fetchEntityPack(bc);
        return Constructor.constructPack(ProgramBusinessCaseEntity, { program: prog });
      });
    });

    SubsClient.registerSub(ProgramEntity, ProgramCharterEntity, prog => {
      return Finder.fetchLites({
        queryName: ProgramCharterEntity,
        filterOptions: [{ token: ProgramCharterEntity.token(bc => bc.program), value: prog }]
      }).then(list => {
        var bc = list.singleOrNull();
        if (bc)
          return Navigator.API.fetchEntityPack(bc);
        return Constructor.constructPack(ProgramCharterEntity, { program: prog });
      });
    });

    DomainRoleOptions.registerMixin(DomainRolePortfolioExtMixin, b => b.composition, ProjectPrioritizationEntity.tryPropertyRoute(a => a.portfolio));
    DomainRoleOptions.registerMixin(DomainRolePortfolioExtMixin, b => b.definition, PortfolioRelationshipEntity.tryPropertyRoute(a => a.source));
    DomainRoleOptions.registerMixin(DomainRolePortfolioExtMixin, b => b.realisation, PlannedBudgetEntity.tryPropertyRoute(a => a.domain));

    Constructor.registerConstructor(PlannedCapacityEntity, async props => {

      var domain = props?.domain;
      var parent: Lite<Entity> | null = null;

      if (domain == null)
        return undefined;

      if (PortfolioEntity.isLite(domain)) {
        parent = await Finder.inDB(domain, PortfolioEntity.token(p => p.entity.parentPortfolio));
        if (parent == null)
          return PlannedCapacityEntity.New({ domain: domain });
      } else if (ProgramEntity.isLite(domain)) {
        parent = await Finder.inDB(domain, ProgramEntity.token(p => p.entity.portfolio));
      }
      else if (ProjectEntity.isLite(domain)) {
        parent = await Finder.inDB(domain, ProjectEntity.token(p => p.entity).mixin(ProjectPortfolioMixin).append(a => a.parentDomain));
      }
      else
        throw `Unsupported source type ${typeof domain}`;

      var parentCapacity = await Finder.find<PlannedCapacityEntity>({
        queryName: PlannedCapacityEntity,
        filterOptions: [{ token: PlannedCapacityEntity.token(pc => pc.domain), value: parent }]
      }, { searchControlProps: { create: false } });

      if (!parentCapacity)
        return undefined;
      var entity = await Navigator.API.fetch(parentCapacity);

      return PlannedCapacityEntity.New({
        domain: domain,
        parent: parentCapacity,
        role: entity.role,
        startDate: entity.startDate,
        endDate: entity.endDate
      });
    });

    Navigator.getSettings(PlanningRoleEntity)!.overrideView(rep => {
      rep.insertAfterLine(p => p.project, l => [<PlanningRoleCapacity ctx={rep.ctx} />]);
    });

    Finder.formatRules.push({
      name: "ProjectProgressType",
      isApplicable: qt => qt.type.name == ProgressType.typeName,
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <div style={{ display: "inline-block", color: getStatusColor(cell) }}>
          <FontAwesomeIcon icon={"circle"} title={cell} />
        </div> : undefined, false, "centered-cell");
      }
    });
    
    Finder.formatRules.push({
      name: "BudgetDTO",
      isApplicable: qt => qt.type.name == "BudgetDTO",
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <BudgetCell cell={cell} /> : undefined, false, "centered-cell");
      }
    });

    Finder.formatRules.push({
      name: "GoalProgresDTO",
      isApplicable: qt => qt.type.name == "GoalProgresDTO",
      formatter: qt => {
        return new Finder.CellFormatter((dtoCell, ctx) => {
          if (!dtoCell)
            return undefined;
          var progress = dtoCell.progress ?? 0;
          var width = Math.abs(Math.min(progress, 1) * 100);

          var formatter = toNumberFormat("P");

          function handleClick(e: React.MouseEvent<any>) {
            e.preventDefault();
            e.stopPropagation();

            Finder.explore({
              queryName: GoalEntity,
              filterOptions: [{ token: GoalEntity.token(a => a.domain), value: ctx.row.entity }]
            });
          }

          const formattedProgress = formatter.format(progress);
          return (
            <button
              type="button"
              className="d-flex border-0 bg-transparent p-0"
              onClick={handleClick}
              aria-label={`Progress: ${formattedProgress}`}>
              <div className="progress" style={{ width: 80, height: 13 }}>
                <div
                  className="progress-bar"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  style={{
                    width: `${width}%`,
                    backgroundColor: progress < 0 ? 'red' : progress > 1 ? 'var(--bs-info)' : 'var(--bs-success)',
                  }}>
                  {formattedProgress}
                </div>
              </div>
            </button>
          );
        }
          , false, "centered-cell");
      }
    });



    Finder.formatRules.push({
      name: "OKRProgress",
      isApplicable: qt => qt.propertyRoute == "(Goal).Progress" && qt.type.name == "number",
      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          const percentage = Math.round(cell * 100);
          return cell ? <div className="progress" style={{ height: 13 }} title={percentage.toString()}>
            <div className="progress-bar" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={1} style={{
              width: `${percentage}%`,
              backgroundColor: cell < 0 ? 'red' : cell > 1 ? 'var(--bs-info)' : 'var(--bs-success)'
            }} >{percentage}%</div>
          </div> : undefined
        }, false, "centered-cell");
      }
    });

    
    Finder.formatRules.push({
      name: "CompletedGoals",
      isApplicable: qt => qt.type.name == "CompletedGoals" ,

      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          const ct = cell as { completed: number, total: number };
          var formatter = toNumberFormat("P");
          const percentage = ct.total > 0 ? Math.round(ct.completed / ct.total * 100) : 0;
          return cell ? <div className="progress" style={{ height: 18 }} title={formatter.format(percentage)}>
            <div className="progress-bar" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} style={{
              width: `${percentage}%`,
              fontSize: 12,
              backgroundColor: ct.completed < 0 ? 'red' : percentage > 100 ? 'purple' : '#2266ff'
            }} >{percentage > 0.3 ? `${ct.completed}/${ct.total}` : null}</div>{percentage <= 30 ? <div style={{ marginLeft: 5 }}>{`${ct.completed}/${ct.total}`}</div> : null}
          </div> : undefined
        }, false, "centered-cell");
      }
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
            }}>{percentage > 30 ? `${percentage}%` : null}</div>{percentage <= 30 ? <div style={{marginLeft: 5 }}>{`${percentage}%`}</div> : null}
          </div> : undefined
        }, false, "centered-cell");
      }
    });




    Finder.addSettings({
      queryName: PortfolioQuery.Domains,
      defaultFilters: [
        { token: "Name", operation: "Contains", pinned: { active: "WhenHasValue", splitValue: true, column: 0 } },
      ],
      allowCreate: false,
    });

    Finder.addSettings({
      queryName: InitiationRequestQuery.InitRequestParents,
      defaultFilters: [],
    })


    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.CreateInitiationRequestFromProgram, {
      isVisible: ()=> false,
    }));


    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.CreateInitiationRequestFromProject, {
      isVisible: () => false,
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectPrioritizationOperation.PrioritzeProjects, {
      group: null,
    }));


    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Rollback, {
      hideOnCanExecute: true,
      icon: 'undo',
      color: 'warning',
     
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectPrioritizationOperation.Approve, {
      hideOnCanExecute: true,
      icon: 'check',
      color: 'success',
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectPrioritizationOperation.Decline, {
      hideOnCanExecute: true,
      icon: 'times',
      color: 'danger',
      commonOnClick: async oc => {
        var reason = await AutoLineModal.show({
          propertyRoute: ProjectPrioritizationEntity.propertyRouteAssert(a => a.declineComment),
          label: null,
          message: PrioritizationMessage.PleaseProvideTheReasonForDecliningThePrioritization.niceToString(),
          allowEmptyValue: false,
          modalSize: "md",
        });
        return reason && oc.defaultClick(reason)
      },
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.BackToManager, {
      hideOnCanExecute: true,
      icon: <FontAwesomeIcon icon='paper-plane' flip={"horizontal"} className="fa-fw icon" />,
      color: 'warning',
      outline: true,
      commonOnClick: async oc => {
        var message = await AutoLineModal.show({
          message: ProjectInitiationMessage.IsThereAnyInformationYouWouldLikeToShareWithTheManager.niceToString(),
          propertyRoute: InitiationRequestEntity.propertyRouteAssert(a => a.messageForManager),
        });
        return oc.defaultClick(message);
      }
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Request, {
      hideOnCanExecute: true,
      icon: 'paper-plane',
      color: 'info',
      outline: false,
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.StartEvaluation, {
      hideOnCanExecute: true,
      icon: 'clipboard-check',
      color: 'info',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.FinishEvaluation, {
      hideOnCanExecute: true,
      icon: 'clipboard-check',
      color: 'primary',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Approve, {
      hideOnCanExecute: true,
      icon: 'check',
      color: 'success',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Suspend, {
      hideOnCanExecute: true,
      icon: 'pause-circle',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Decline, {
      hideOnCanExecute: true,
      icon: 'times',
      color: 'danger',
      commonOnClick: async oc => {
        const reason = await askDeclineReason();
        return !reason ? undefined : oc.defaultClick(reason).then(r => {
          if (oc instanceof EntityOperationContext)
            oc.frame?.onClose?.()
        });
      },
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Retry, {
      hideOnCanExecute: true,
      icon: 'redo',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Delete, {
      hideOnCanExecute: true,
    }));
  }

  export namespace API {
    export function getPlanOverviewInfo(litekey: string): Promise<PlanOverviewInfo[]> {
      return ajaxGet({ url: `/api/wp/getPlanOverviewInfo/${litekey}` });
    }

    export function getCustomProperties(lite: Lite<IDomainEntity>): Promise<InitiationRequestPropertyEntity[]> {
      return ajaxGet({ url: `/api/domain/customProperties/${liteKey(lite)}` });
    }

    export function getReportingParentsInfo(lite: Lite<IDomainEntity>): Promise<ReportingParentInfo[]> {
      return ajaxGet({ url: `/api/domain/reportingParents/${liteKey(lite)}` });
    }
  }

  export function askDeclineReason(): Promise<string | undefined> {
    return AutoLineModal.show({
      propertyRoute: InitiationRequestEntity.propertyRouteAssert(a => a.declineReason),
      label: null,
      message: ProjectInitiationMessage.PleaseProvideTheReasonForDecliningTheRequest.niceToString(),
      allowEmptyValue: false,
      modalSize: "md",
    });
  }
}

export function BudgetCell(p: { cell: BudgetDTO }): React.JSX.Element {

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
                  <td className="text-cell">{PlannedBudgetMessage.Budget.niceToString()}</td>
                  <td className="numeric-cell">{p.cell.budget == null ? " - " : numFormat.format(p.cell.budget) + " €"}</td>
                </tr>
                <tr>
                  <td className="text-cell">{PlannedBudgetMessage.Allocated.niceToString()}</td>
                  <td className="numeric-cell">{p.cell.allocated == null ? " - " : numFormat.format(p.cell.allocated) + " €"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Tooltip>
      }>
      <div>
        <BudgetProgressBar dto={p.cell} />
      </div>
    </OverlayTrigger>
  );
}

function PlanningRoleCapacity(p: { ctx: TypeContext<PlanningRoleEntity> }) {
  var mixin = getMixin(p.ctx.value, PlanningRolePlannedCapacityMixin);
  return <EntityLine ctx={p.ctx.subCtx(PlanningRolePlannedCapacityMixin).subCtx(s => s.capacity, { labelColumns: 4 })}
    findOptions={{
      queryName: PlannedCapacityEntity,
      filterOptions: [
        { token: PlannedCapacityEntity.token(c => c.domain), value: p.ctx.value.project, frozen: true }
      ]
    }} onChange={e => {
      if (mixin.capacity) {
        p.ctx.value.name = getToString((mixin.capacity.model as PlannedCapacityLiteModel).role);
        p.ctx.frame?.frameComponent.forceUpdate();
      }
    }}
  />;  
}

function BudgetProgressBar(p: { dto: BudgetDTO }) {
  var budget = p.dto.allocated;
  var allocated = p.dto.budget;
  var color = budget == allocated ? 'green' : budget < allocated ? 'red' : 'orange';
  return (
    <div className="progress" >
      <div
        className={classes("progress-bar")}
        role="progressbar"
        aria-valuenow={allocated}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ backgroundColor: color, width: `${allocated! * 100 / budget}%`, opacity: 1 }}
      ></div>
      <div
        className={classes("progress-bar")}
        role="progressbar"
        aria-valuenow={allocated}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ backgroundColor: color, width: `${(budget - (allocated ?? 0)) * 100 / budget}%`, opacity: .5 }}
      ></div>
    </div>
  )
}

interface BudgetDTO {
  budget: number,
  allocated: number
}

export interface PlanOverviewInfo {
  lite: Lite<ProjectEntity> | Lite<ProgramEntity> | Lite<PortfolioEntity> | Lite<ProjectWorkPackageEntity>;
  parent: Lite<ProjectEntity> | Lite<ProgramEntity> | Lite<PortfolioEntity> | Lite<ProjectWorkPackageEntity> | null;
  startDate: string;
  endDate: string;
  progress: number;
  level: PlanLevel;
  milestones: MilestoneEntity[];
  projectPlan: Lite<ProjectPlanEntity> | null;
  depth: number;
}

export interface ReportingParentInfo {
  parent: Lite<IDomainEntity>;
  name: string;
  responsible: string;
  directParent: boolean;
}
