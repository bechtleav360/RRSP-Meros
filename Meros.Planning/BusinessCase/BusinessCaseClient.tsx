import * as React from 'react'
import { RouteObject } from 'react-router'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { EntityOperationSettings, Operations } from '@framework/Operations'
import * as AppContext from "@framework/AppContext"
import { ProjectClient } from '../../Meros.Project/ProjectClient';
import { liteKey } from '@framework/Signum.Entities';
import { QueryString } from '../../../Framework/Signum/React/QueryString';
import { BusinessCaseEntity, BusinessCaseMessage, BusinessCaseOperation } from './Meros.Planning.BusinessCase';
import AutoLineModal from '../../../Framework/Signum/React/AutoLineModal';

export namespace BusinessCaseClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(BusinessCaseEntity, m => import('./Templates/BusinessCase'), { modalDialogClass: 'modal-max-width' }));

    Operations.addSettings(new EntityOperationSettings(BusinessCaseOperation.CreateBaseLine, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "gear",
      commonOnClick: async oc => {
        var title = await AutoLineModal.show({
          type: { name: "string" },
          initialValue: "",
          modalSize: "md",
          message: BusinessCaseMessage.PleaseTypeInTheTitleOfBaseLine.niceToString(),
          title: BusinessCaseMessage.BaseLineTitle.niceToString()
        });
        if (title === undefined)
          return;
        return oc.defaultClick(title);
      }
    }));
  }
}
