import React, { ReactEventHandler } from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import {
    CapacityRoleEntity,
  KeyResultEntity,
  ObjectiveEntity, PlannedBudgetEntity, PlannedBudgetMessage, PlannedCapacityEntity, PlannedCapacityMessage, PortfolioApprovalEntity, PortfolioEvaluationCriteriaEntity,
  PortfolioGlobalConfigurationEntity, PortfolioRelationshipEntity, PrioritizationMessage, ProjectInitiationMessage, InitiationRequestEntity, ProjectInitiationRequestLiteModel, InitiationRequestOperation,
  ProjectPrioritizationEntity,
  ProjectPrioritizationOperation,
  ProjectStatusKeyResultsMixin,
  PortfolioApprovalOperation,
  PlanningRolePlannedCapacityMixin,
  PlannedCapacityLiteModel,
  PlanLevelColorConfigEntity,
  PlanLevel,
} from './Meros.Portfolio'
import { Finder } from '../../Framework/Signum/React/Finder';
import { getStatusColor, StatusReportClient } from '../Meros.StatusReport/StatusReportClient'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { DomainRolePortfolioMixin, PortfolioEntity, ProgramEntity, ProgressType, ProjectEntity, ProjectPermission } from '../Meros.Project/Meros.Project';
import { EntityOperationContext, EntityOperationSettings, Operations } from '../../Framework/Signum/React/Operations';
import { MeetingProtocolEntity } from '../Meros.Protocol/Meros.Protocol';
import AutoLineModal from '../../Framework/Signum/React/AutoLineModal';
import { toNumberFormat } from '@framework/Reflection';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { classes } from '../../Framework/Signum/React/Globals';
import { Entity, getMixin, getToString, Lite } from '@framework/Signum.Entities';
import ProjectStatusKeyResults from './Templates/ProjectStatusKeyResults';
import { Constructor } from '../../Framework/Signum/React/Constructor';
import SelectorModal from '../../Framework/Signum/React/SelectorModal';
import { FrameModalManager } from '../../Framework/Signum/React/Frames/FrameModal';
import MessageModal from '../../Framework/Signum/React/Modals/MessageModal';
import { isPermissionAuthorized } from '../../Framework/Signum/React/AppContext';
import { ImportComponent } from '../../Framework/Signum/React/ImportComponent';
import { ajaxGet } from '../../Framework/Signum/React/Services';
import { StatusReportEntity } from '../Meros.StatusReport/Meros.StatusReport';
import { QueryString } from '../../Framework/Signum/React/QueryString';
import * as AppContext from "@framework/AppContext"
import { PlanningRoleEntity } from '../Meros.Planning/Base/Meros.Planning.Base';
import { ProjectPlanEntity, ProjectWorkPackageEntity } from '../Meros.Planning/WorkPackage/Meros.Planning.WorkPackage';
import { TypeContext } from '@framework/TypeContext';
import { EntityLine } from '../../Framework/Signum/React/Lines';

export namespace PortfolioClient {

  export function start(options: { routes: RouteObject[] }): void {

    ChangeLogClient.registerChangeLogModule("Meros.Portfolio", () => import("./Changelog"));

    options.routes.push({ path: "/planOverview/:liteKey", element: <ImportComponent onImport={() => import("./Templates/PlanOverviewPage")} /> });

    Navigator.addSettings(new EntitySettings(PortfolioGlobalConfigurationEntity, a => import('./Templates/PortfolioGlobalConfiguratio'), { isCreable: 'Never', modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(InitiationRequestEntity, a => import('./Templates/InitiationRequest'), {
      modalSize: 'xl',
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreateProject) ? 'Always' : 'Never'
    }));
    Navigator.addSettings(new EntitySettings(PortfolioEvaluationCriteriaEntity, a => import('./Templates/PortfolioEvaluationCriteria')));
    Navigator.addSettings(new EntitySettings(PlannedCapacityEntity, a => import('./Templates/PlannedCapacity')));
    Navigator.addSettings(new EntitySettings(PlannedBudgetEntity, a => import('./Templates/PlannedBudget')));
    Navigator.addSettings(new EntitySettings(PortfolioRelationshipEntity, a => import('./Templates/PortfolioRelationship')));
    Navigator.addSettings(new EntitySettings(PortfolioApprovalEntity, a => import('./Templates/PortfolioApproval')));
    Navigator.addSettings(new EntitySettings(ObjectiveEntity, a => import('./Templates/Objective')));
    Navigator.addSettings(new EntitySettings(KeyResultEntity, undefined, { isFindable: true }));
    Navigator.addSettings(new EntitySettings(ProjectPrioritizationEntity, a => import('./Templates/ProjectPrioritization')));
    Navigator.addSettings(new EntitySettings(PlanLevelColorConfigEntity, m => import('./Templates/PlanLevelColorConfig'), { modalSize: 'md' }));

    StatusReportClient.Options.KeyResults = ctx => <ProjectStatusKeyResults ctx={ctx.subCtx(ProjectStatusKeyResultsMixin)} />;

    Constructor.registerConstructor(InitiationRequestEntity, props => InitiationRequestEntity.New({ type: 'StandaloneProject', ...props }));

    Constructor.registerConstructor(PlannedCapacityEntity, async props => {

      var source = props?.source;
      var parent: Lite<Entity> | null = null;

      if (source == null)
        return undefined;
      if (PortfolioEntity.isLite(source)) {
        parent = await Finder.inDB(source, PortfolioEntity.token(p => p.entity.parentPortfolio));
        if (parent == null)
          return PlannedCapacityEntity.New({ source: source });
      }
      else if (InitiationRequestEntity.isLite(source)) {
        var model = source.model as ProjectInitiationRequestLiteModel;
        if (model.type == 'ProjectInsideProgram')
          parent = await Finder.inDB(source, InitiationRequestEntity.token(p => p.entity.parentProgramInitiationRequest));        
        else
          parent = await Finder.inDB(source, InitiationRequestEntity.token(p => p.entity.portfolio));
      }
      else
        throw `Unsupported source type ${typeof source}`;

      var parentCapacity = await Finder.find<PlannedCapacityEntity>({
        queryName: PlannedCapacityEntity,
        filterOptions: [{ token: PlannedCapacityEntity.token(pc => pc.source), value: parent }]
      }, { searchControlProps: { create: false } });

      if (!parentCapacity)
        return undefined;
      var entity = await Navigator.API.fetch(parentCapacity);
      return PlannedCapacityEntity.New({
        source: source,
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
          <FontAwesomeIcon icon={"circle"} />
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
      name: "ObjectivesProgresDTO",
      isApplicable: qt => qt.type.name == "ObjectivesProgresDTO",
      formatter: qt => {
        return new Finder.CellFormatter((dtoCell, ctx) => {
          if (!dtoCell)
            return undefined;
          var progress = dtoCell.progress * 1000 / 10;
          var hasWarning = dtoCell.hasWarning;
          var width = Math.abs(progress);
          if (width > 100)
            width = 100;
          function handleClick(e: React.MouseEvent<any>) {
            e.preventDefault();
            e.stopPropagation();
            if (PortfolioEntity.isLite(ctx.row.entity)) {
              Finder.inDB<Lite<ObjectiveEntity>>(ctx.row.entity, PortfolioEntity.token(p => p.entity).expression("Objective")).then(obj => obj && Navigator.view(obj));
            }
            else if (InitiationRequestEntity.isLite(ctx.row.entity)) {
              Finder.inDB<Lite<ObjectiveEntity>>(ctx.row.entity, InitiationRequestEntity.token(p => p.entity).expression("Objective")).then(obj => obj && Navigator.view(obj));
            }

            else
              throw "Object Progressbar doesn't support this Entity";
          }

          return <div className='d-flex' onClick={handleClick} style={{ cursor: 'pointer' }}>
            <div className="progress" style={{ width: 80, height: 13 }} title={(progress).toString()} onClick={handleClick} >
              <div className="progress-bar" role="progressbar" onClick={handleClick} style={{
                width: `${width}%`,
                backgroundColor: progress < 0 ? 'red' : progress > 100 ? 'var(--bs-info)' : 'var(--bs-success)'
              }} >{progress}%</div>
            </div>
            {hasWarning && <FontAwesomeIcon className='ms-1' icon='warning' color='orange' fontSize='12' onClick={handleClick} />}
          </div>;

        }
          , false, "centered-cell");
      }
    });

    Finder.addSettings({
      queryName: ObjectiveEntity,
      hiddenColumns: [
        { token: ObjectiveEntity.token(o => o.entity).expression("HasWarning") },
      ],
      formatters: {
        'Shortcuts': new Finder.CellFormatter((a, ctx) => !a ? undefined :
          <div style={{ textAlign: 'center' }}>
            <a href='#' title={MeetingProtocolEntity.nicePluralName()}
              onClick={e => {
                e.preventDefault();
                Finder.explore({
                  queryName: MeetingProtocolEntity,
                  filterOptions: [{ token: MeetingProtocolEntity.token(mp => mp.domain), value: ctx.row.entity, frozen: true }]
                });
              }}>
              <FontAwesomeIcon icon='handshake' color='gray' />
            </a>
          </div>, false)
      }
    });

    Finder.formatRules.push({
      name: "OKRProgress",
      isApplicable: qt => qt.propertyRoute == "(Objective).Progress" || qt.propertyRoute == "(KeyResult).Progress",
      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          console.log(ctx);
          const percentage = Math.round(cell * 100);
          return cell ? <div className="progress" style={{ height: 13 }} title={percentage.toString()}>
            <div className="progress-bar" role="progressbar" style={{
              width: `${percentage}%`,
              backgroundColor: cell < 0 ? 'red' : cell > 1 ? 'var(--bs-info)' : 'var(--bs-success)'
            }} >{percentage}%</div>
          </div> : undefined
        }, false, "centered-cell");
      }
    });

    Finder.addSettings({
      queryName: InitiationRequestEntity,
      formatters: {
        'Shortcuts': new Finder.CellFormatter((a, ctx) => !a ? undefined :
          <div style={{ textAlign: 'center' }}>
            <a href='#' title={MeetingProtocolEntity.nicePluralName()}
              onClick={e => {
                e.preventDefault();
                Finder.explore({
                  queryName: MeetingProtocolEntity,
                  filterOptions: [{ token: MeetingProtocolEntity.token(mp => mp.domain), value: ctx.row.entity, frozen: true }]
                });
              }}>
              <FontAwesomeIcon icon='handshake' color='gray' />
            </a>
          </div>, false)
      }
    });

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.CreateProject, {
      hideOnCanExecute: true,
      icon: 'circle-right',
      color: 'info',
      commonOnClick: async oc => {
        return oc.defaultClick().then(r => {
          if (oc instanceof EntityOperationContext)
            oc.frame?.onClose()
        });
      },
      contextualFromMany: {
        isVisible: e => !e.canExecute,
        onClick: async oc => {
          return oc.defaultClick();
        }
      },
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.SelectProject, {
      hideOnCanExecute: true,
      icon: 'magnifying-glass',
      color: 'info',
      commonOnClick: async oc => {
        var project = await AutoLineModal.show({
          propertyRoute: InitiationRequestEntity.propertyRouteAssert(a => a.assignedProject),
          label: null,
          allowEmptyValue: false,
          modalSize: "md",
          
        });
        return project && oc.defaultClick(project).then(r => {
          if (oc instanceof EntityOperationContext)
            oc.frame?.onClose()
        });
      },
    }));

    Operations.addSettings(new EntityOperationSettings(PortfolioApprovalOperation.FinishApproval, {
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectPrioritizationOperation.PrioritzeProjects, {
      group: null,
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

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Request, {
      hideOnCanExecute: true,
      icon: 'paper-plane',
      color: 'primary',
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
      isVisible: e => e.entity.type == 'ProjectInsideProgram',
      hideOnCanExecute: true,
      icon: 'check',
      color: 'success',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Suspend, {
      isVisible: e => e.entity.type == 'ProjectInsideProgram',
      hideOnCanExecute: true,
      icon: 'pause-circle',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Decline, {
      isVisible: e => e.entity.type == 'ProjectInsideProgram',
      hideOnCanExecute: true,
      icon: 'times',
      color: 'danger',
      commonOnClick: async oc => {
        var reason = await AutoLineModal.show({
          propertyRoute: InitiationRequestEntity.propertyRouteAssert(a => a.declineReason),
          label: null,
          message: ProjectInitiationMessage.PleaseProvideTheReasonForDecliningTheRequest.niceToString(),
          allowEmptyValue: false,
          modalSize: "md",
        });
        return reason && oc.defaultClick(reason).then(r => {
          if (oc instanceof EntityOperationContext)
            oc.frame?.onClose()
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

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.CreateProgram, {
      hideOnCanExecute: true,
    }));

  }

  export namespace API {
    export function getPlanOverviewInfo(litekey: string): Promise<PlanOverviewInfo[]> {
      return ajaxGet({ url: `/api/wp/getPlanOverviewInfo/${litekey}` });
    }
  }
}

export function BudgetCell(p: { cell: BudgetDTO }): React.JSX.Element {

  var numFormat = toNumberFormat("c");

  return (
    <OverlayTrigger
      placement={"bottom"}
      overlay={
        <Tooltip >
          <div style={{ color: 'black' }}>
            <table className="table table-sm bg-light m-0">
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
  var initialRequest = Finder.useInDB(p.ctx.value.project, ProjectEntity.token(p => p.entity).expression("InitiationRequest"), [p.ctx.value.project]);
  if (initialRequest == null)
    return null;
  var mixin = getMixin(p.ctx.value, PlanningRolePlannedCapacityMixin);
  return <EntityLine ctx={p.ctx.subCtx(PlanningRolePlannedCapacityMixin).subCtx(s => s.capacity)}
    findOptions={{
      queryName: PlannedCapacityEntity,
      filterOptions: [{ token: PlannedCapacityEntity.token(c => c.source), value: initialRequest, frozen: true }]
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
        style={{ backgroundColor: color, width: `${allocated! * 100 / budget}%`, opacity: 1 }}
      ></div>
      <div
        className={classes("progress-bar")}
        role="progressbar"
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
  projectPlan: Lite<ProjectPlanEntity> | null;
  depth: number;
}
