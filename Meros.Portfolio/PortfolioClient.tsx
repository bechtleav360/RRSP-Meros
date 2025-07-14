import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import {
    KeyResultEntity,
  ObjectiveEntity, PlannedBudgetEntity, PlannedCapacityEntity, PortfolioApprovalEntity, PortfolioEntity, PortfolioEvaluationCriteriaEntity,
  PortfolioGlobalConfigurationEntity, PortfolioRelationshipEntity, ProjectInitiationMessage, ProjectInitiationRequestEntity, ProjectInitiationRequestOperation  
} from './Meros.Portfolio'
import { Finder } from '../../Framework/Signum/React/Finder';
import { getStatusColor } from '../Meros.ProjectStatusReport/ProjectStatusReportClient'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ProjectProgressType } from '../Meros.Project/Meros.Project';
import { EntityOperationContext, EntityOperationSettings, Operations } from '../../Framework/Signum/React/Operations';
import { MeetingProtocolEntity } from '../Meros.Protocol/Meros.Protocol';
import AutoLineModal from '../../Framework/Signum/React/AutoLineModal';

export namespace PortfolioClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.Portfolio", () => import("./Changelog"));

    Navigator.addSettings(new EntitySettings(PortfolioEntity, a => import('./Templates/Portfolio'), { modalSize: 'xl', supportsAdditionalTabs: true }));
    Navigator.addSettings(new EntitySettings(PortfolioGlobalConfigurationEntity, a => import('./Templates/PortfolioGlobalConfiguratio'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(ProjectInitiationRequestEntity, a => import('./Templates/ProjectInitiationRequest'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(PortfolioEvaluationCriteriaEntity, a => import('./Templates/PortfolioEvaluationCriteria')));
    Navigator.addSettings(new EntitySettings(PlannedCapacityEntity, a => import('./Templates/PlannedCapacity')));
    Navigator.addSettings(new EntitySettings(PlannedBudgetEntity, a => import('./Templates/PlannedBudget')));
    Navigator.addSettings(new EntitySettings(PortfolioRelationshipEntity, a => import('./Templates/PortfolioRelationship')));
    Navigator.addSettings(new EntitySettings(PortfolioApprovalEntity, a => import('./Templates/PortfolioApproval')));
    Navigator.addSettings(new EntitySettings(ObjectiveEntity, a => import('./Templates/Objective')));
    Navigator.addSettings(new EntitySettings(KeyResultEntity, undefined, { isFindable: true }));

    Finder.formatRules.push({
      name: "ProjectProgressType",
      isApplicable: qt => qt.type.name == ProjectProgressType.typeName,
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <div style={{ display: "inline-block", color: getStatusColor(cell) }}><FontAwesomeIcon icon={"circle"} /></div> : undefined, false, "centered-cell");      
      }
    });

    Finder.addSettings({
      queryName: ProjectInitiationRequestEntity,
      formatters: {
        'Shortcuts': new Finder.CellFormatter((a, ctx) => !a ? undefined :
          <div style={{ textAlign: 'center' }}>
            <a href='#' title={MeetingProtocolEntity.nicePluralName()}
              onClick={e => {
              e.preventDefault();
              Finder.explore({
                queryName: MeetingProtocolEntity,
                filterOptions: [{ token: MeetingProtocolEntity.token(mp => mp.project), value: ctx.row.entity, frozen: true }]
              });
            }}>
              <FontAwesomeIcon icon='handshake' color='gray' />
            </a>
          </div>, false)
      }
    });

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.CreateProject, {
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

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.Request, {
      hideOnCanExecute: true,
      icon: 'paper-plane',
      color: 'primary',
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.StartEvaluation, {
      hideOnCanExecute: true,
      icon: 'clipboard-check',
      color: 'info',
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.FinishEvaluation, {
      hideOnCanExecute: true,
      icon: 'clipboard-check',
      color: 'primary',
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.Approve, {
      hideOnCanExecute: true,
      icon: 'check',
      color: 'success',
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.Suspend, {
      hideOnCanExecute: true,
      icon: 'pause-circle',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.Decline, {
      hideOnCanExecute: true,
      icon: 'times',
      color: 'danger',
      commonOnClick: async oc => {
        var reason = await AutoLineModal.show({
          propertyRoute: ProjectInitiationRequestEntity.propertyRouteAssert(a => a.declineReason),
          label : null,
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

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.Retry, {
      hideOnCanExecute: true,
      icon: 'redo',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectInitiationRequestOperation.Delete, {
      hideOnCanExecute: true,
    }));
  }
  
  export namespace API {
  }
}
