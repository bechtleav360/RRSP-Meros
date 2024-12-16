import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { CheckInEntity } from "./Meros.Career.CheckIn";
import { Constructor } from "@framework/Constructor";
import { DateTime } from "luxon";
import { EntityOperationSettings, Operations } from "@framework/Operations";
import { EntityOperations } from "@framework/Operations/EntityOperations";
import { UserCareerOperation } from "../Meros.Career";

export namespace CheckInClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(CheckInEntity, m => import('./Templates/CheckIn')));
    Constructor.registerConstructor(CheckInEntity, props => CheckInEntity.New({ agreedOn: DateTime.now().toISODate()!, ...props }));
    Operations.addSettings(new EntityOperationSettings(UserCareerOperation.ChangeKey, { isVisible: eoc => false }));
  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
