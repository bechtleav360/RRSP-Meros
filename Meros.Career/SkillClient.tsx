import * as React from "react";
import { RouteObject } from 'react-router'
import { ajaxPost } from '@framework/Services'
import { SkillEntity, SkillGroupEntity, UserSkillEntity } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';

export namespace SkillClient {
  
  export function start(options: { routes: RouteObject[] }) {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(SkillGroupEntity, m => import('./Templates/SkillGroup'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(SkillEntity, m => import('./Templates/SkillSubGroup'), { modalSize: "md" }));
    Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Templates/UserSkill'), { modalSize: "xl" }));

  }
  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
