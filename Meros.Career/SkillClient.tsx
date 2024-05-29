import * as React from "react";
import { RouteObject } from 'react-router'
import { ajaxPost } from '@framework/Services'
import { EducationEntity, ExperienceEntity, SkillEntity, SkillGroupEntity, UserSkillEntity } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';

export namespace SkillClient {
  
  export function start(options: { routes: RouteObject[] }) {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(SkillGroupEntity, m => import('./Skills/SkillGroup')));
    Navigator.addSettings(new EntitySettings(SkillEntity, m => import('./Skills/Skill')));
    Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Skills/UserSkill')));
    Navigator.addSettings(new EntitySettings(ExperienceEntity, m => import('./Skills/Experience')));
    Navigator.addSettings(new EntitySettings(EducationEntity, m => import('./Skills/Education')));

  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
