import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { PlanningEntity, PlanningOperation, PlanningTargetEntity } from "./Meros.Career.Planning";
import { Constructor } from "@framework/Constructor";
import { Finder } from "@framework/Finder";
import { UserEntity, UserState } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationSettings, Operations } from "@framework/Operations";

export namespace PlanningClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(PlanningEntity, m => import('./Templates/Planning'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(PlanningTargetEntity, undefined, { isViewable: "Never" }));
    
    Constructor.registerConstructor(PlanningEntity, async props => {
      var user = props?.user ?? await Finder.find({
        queryName: UserEntity,
        filterOptions:[
          {token: UserEntity.token(u => u.state), value: UserState.value('Active')},
        ]
      });
  
      if (user == null)
        return undefined; 
      return await Operations.API.constructFromLite(user, PlanningOperation.CreatePlanFromUser);
    });

    Operations.addSettings(new EntityOperationSettings(PlanningOperation.CreatePlanFromUser, { isVisible: a => false }));
    Operations.addSettings(new EntityOperationSettings(PlanningOperation.Activate, {
      hideOnCanExecute: true,
      color: "success",
      icon: "arrow-up"
    }));

    Operations.addSettings(new EntityOperationSettings(PlanningOperation.BackToDraft, {
      hideOnCanExecute: true,
      color: "warning",
      icon: "undo"
    }));

    Operations.addSettings(new EntityOperationSettings(PlanningOperation.Close, {
      hideOnCanExecute: true,
      color: "info",
      icon: "box-archive"
    }));

    Operations.addSettings(new EntityOperationSettings(PlanningOperation.Reopen, {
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
