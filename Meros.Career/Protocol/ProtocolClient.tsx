import * as React from "react";
import { RouteObject } from 'react-router';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ProtocolEntity } from "./Meros.Career.Protocol";
import { Constructor } from "@framework/Constructor";
import { DateTime } from "luxon";
import { EntityOperationSettings, Operations } from "@framework/Operations";
import { EntityOperations } from "@framework/Operations/EntityOperations";
import { UserCareerOperation } from "../Meros.Career";

export namespace ProtocolClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(ProtocolEntity, m => import('./Templates/Protocol')));
    Constructor.registerConstructor(ProtocolEntity, props => ProtocolEntity.New({ agreedOn: DateTime.now().toISODate()!, ...props }));
    Operations.addSettings(new EntityOperationSettings(UserCareerOperation.ChangeKey, { isVisible: eoc => false }));
  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
