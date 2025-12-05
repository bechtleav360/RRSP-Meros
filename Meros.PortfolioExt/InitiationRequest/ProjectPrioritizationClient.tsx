import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import {
  InitiationRequestEntity, InitiationRequestGlobalConfigurationEntity, InitiationRequestOperation,
  InitiationRequestPropertyEntity, InitiationRequestQuery, PortfolioEvaluationCriteriaEntity, PrioritizationMessage, ProjectInitiationMessage, ProjectPrioritizationEntity, ProjectPrioritizationOperation
} from './Meros.PortfolioExt.InitiationRequest';
import { IDomainEntity, ProgramEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { getTypeInfo } from '@framework/Reflection';
import SelectorModal from '@framework/SelectorModal';
import { Finder } from '@framework/Finder';
import { Constructor } from '@framework/Constructor';
import { EntityOperationContext, EntityOperationSettings, Operations } from '@framework/Operations';
import AutoLineModal from '@framework/AutoLineModal';
import { FontAwesomeIcon } from '@framework/Lines';
import { Lite } from '@framework/Signum.Entities';


export namespace ProjectPrioritizationClient {

  export function start(options: { routes: RouteObject[], projectPriorization: boolean }): void {

    Navigator.addSettings(new EntitySettings(ProjectPrioritizationEntity, a => import('./Templates/ProjectPrioritization')));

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
  }

  export namespace API {


  }

}
