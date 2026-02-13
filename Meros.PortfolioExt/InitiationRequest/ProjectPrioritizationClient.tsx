import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import {
  
  PrioritizationMessage, ProjectPrioritizationEntity, ProjectPrioritizationOperation
} from './Meros.PortfolioExt.InitiationRequest';
import { EntityOperationSettings, Operations } from '@framework/Operations';
import AutoLineModal from '@framework/AutoLineModal';


export namespace ProjectPrioritizationClient {

  export function start(options: { routes: RouteObject[], projectPriorization: boolean }): void {

    Navigator.addSettings(new EntitySettings(ProjectPrioritizationEntity, a => import('./Templates/ProjectPrioritization')));

    Operations.addSettings(new EntityOperationSettings(ProjectPrioritizationOperation.Approve, {
      hideOnCanExecute: true,
      icon: 'check',
      color: 'success',
    }))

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
