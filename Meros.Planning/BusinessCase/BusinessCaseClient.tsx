import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { EntityOperationSettings, Operations } from '@framework/Operations'
import { BusinessCaseEntity, BusinessCaseMessage, BusinessCaseOperation, ProjectCharterEntity, ProjectCharterMessage, ProjectCharterOperation, ProjectCharterTextBlockEntity } from './Meros.Planning.BusinessCase';
import AutoLineModal from '../../../Framework/Signum/React/AutoLineModal';
import { PropertyRouteEntity } from '../../../Framework/Signum/React/Signum.Basics';
import { ajaxGet } from '../../../Framework/Signum/React/Services';

export namespace BusinessCaseClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(BusinessCaseEntity, m => import('./Templates/BusinessCase'), { modalMaxWidth: true }));
    Navigator.addSettings(new EntitySettings(ProjectCharterEntity, m => import('./Templates/ProjectCharter'), { modalMaxWidth: true }));
    Navigator.addSettings(new EntitySettings(ProjectCharterTextBlockEntity, b => import('./Templates/ProjectCharterTextBlock'), { isCreable: "Always", modalSize: 'xl' }));

    Operations.addSettings(new EntityOperationSettings(BusinessCaseOperation.CreateBaseline, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "gear",
      commonOnClick: async oc => {
        var title = await AutoLineModal.show({
          type: { name: "string" },
          initialValue: "",
          modalSize: "md",
          message: BusinessCaseMessage.PleaseTypeInTheTitleOfBaseline.niceToString(),
          title: BusinessCaseMessage.BaselineTitle.niceToString()
        });
        if (title === undefined)
          return;
        return oc.defaultClick(title);
      }
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectCharterOperation.CreateBaseline, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "gear",
      commonOnClick: async oc => {
        var title = await AutoLineModal.show({
          type: { name: "string" },
          initialValue: "",
          modalSize: "md",
          message: ProjectCharterMessage.PleaseTypeInTheTitleOfBaseline.niceToString(),
          title: ProjectCharterMessage.BaselineTitle.niceToString()
        });
        if (title === undefined)
          return;
        return oc.defaultClick(title);
      }
    }));
  }
}
