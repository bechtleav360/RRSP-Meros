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
  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
