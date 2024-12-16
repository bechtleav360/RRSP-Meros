import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { AgreementEntity, AgreementOperation, AgreementTargetEntity } from "./Meros.Career.Agreement";
import { Constructor } from "@framework/Constructor";
import { Finder } from "@framework/Finder";
import { UserEntity, UserState } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationSettings, Operations } from "@framework/Operations";

export namespace AgreementClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(AgreementEntity, m => import('./Templates/Agreement'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(AgreementTargetEntity, undefined, { isViewable: "Never" }));
    
    Constructor.registerConstructor(AgreementEntity, async props => {
      var user = props?.user ?? await Finder.find({
        queryName: UserEntity,
        filterOptions:[
          {token: UserEntity.token(u => u.state), value: UserState.value('Active')},
        ]
      });
  
      if (user == null)
        return undefined; 
      return await Operations.API.constructFromLite(user, AgreementOperation.CreateAgreementFromUser);
    });

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.CreateAgreementFromUser, { isVisible: a => false }));
    Operations.addSettings(new EntityOperationSettings(AgreementOperation.Activate, {
      hideOnCanExecute: true,
      color: "success",
      icon: "arrow-up"
    }));

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.BackToDraft, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "undo"
    }));

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.Close, {
      hideOnCanExecute: true,
      color: "info",
      icon: "box-archive"
    }));

    Operations.addSettings(new EntityOperationSettings(AgreementOperation.Reopen, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "undo"
    }));
  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
