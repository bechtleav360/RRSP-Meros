import * as React from "react";
import { RouteObject } from 'react-router'
import { ajaxPost } from '@framework/Services'
import { CarrerPathEntity, OrganizationalUnitEntity, PositionEntity, PracticeEntity, RoleDefinitionEntity, SalaryRangeEntity } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';

export namespace CarrerClient {
  
  export function start(options: { routes: RouteObject[] }) {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(OrganizationalUnitEntity, m => import('./Career/OrganizationalUnit')));
    Navigator.addSettings(new EntitySettings(PositionEntity, m => import('./Career/Position')));
    Navigator.addSettings(new EntitySettings(SalaryRangeEntity, m => import('./Career/SalaryRange'), { modalSize: "xl" }));
    Navigator.addSettings(new EntitySettings(PracticeEntity, m => import('./Career/Practice')));
    Navigator.addSettings(new EntitySettings(RoleDefinitionEntity, m => import('./Career/RoleDefinition')));
    Navigator.addSettings(new EntitySettings(CarrerPathEntity, m => import('./Career/CarrerPath')));

  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
