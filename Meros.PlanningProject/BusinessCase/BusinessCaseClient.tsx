import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { EntityOperationSettings, Operations } from '@framework/Operations'
import { BusinessCaseEntity, BusinessCaseMessage, BusinessCaseOperation, CharterEntity, ProjectCharterMessage, CharterOperation, CharterTextBlockEntity } from './Meros.PlanningProject.BusinessCase';
import AutoLineModal from '../../../Framework/Signum/React/AutoLineModal';
import { PropertyRouteEntity } from '../../../Framework/Signum/React/Signum.Basics';
import { SubsClient } from '@extensions/Signum.Toolbar/Subs/SubsClient';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import { ajaxGet } from '../../../Framework/Signum/React/Services';

export namespace BusinessCaseClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(BusinessCaseEntity, m => import('./Templates/BusinessCase'), { modalMaxWidth: true }));
    Navigator.addSettings(new EntitySettings(CharterEntity, m => import('./Templates/ProjectCharter'), { modalMaxWidth: true }));
    Navigator.addSettings(new EntitySettings(CharterTextBlockEntity, b => import('./Templates/ProjectCharterTextBlock'), { isCreable: "Always", modalSize: 'xl' }));

    SubsClient.registerSub(ProjectEntity, BusinessCaseEntity, proj => {
      return Finder.fetchLites({
        queryName: BusinessCaseEntity,
        filterOptions: [{ token: BusinessCaseEntity.token(bc => bc.domain), value: proj }]
      }).then(list => {
        var bc = list.singleOrNull();
        if (bc)
          return Navigator.API.fetchEntityPack(bc);
        return Constructor.constructPack(BusinessCaseEntity, { domain: proj });
      });
    });

    SubsClient.registerSub(ProjectEntity, CharterEntity, proj => {
      return Finder.fetchLites({
        queryName: CharterEntity,
        filterOptions: [{ token: CharterEntity.token(bc => bc.domain), value: proj }]
      }).then(list => {
        var bc = list.singleOrNull();
        if (bc)
          return Navigator.API.fetchEntityPack(bc);
        return Constructor.constructPack(CharterEntity, { domain: proj });
      });
    });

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

    Operations.addSettings(new EntityOperationSettings(CharterOperation.CreateBaseline, {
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

  export namespace API {
    export function getProjectCharterPropertyRoutes(): Promise<PropertyRouteEntity[] | null> {
      return ajaxGet({ url: "/api/planning/getProjectCharterPropertyRoutes" });
    }
  } 
}
