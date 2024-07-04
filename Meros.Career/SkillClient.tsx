import * as React from "react";
import { RouteObject } from 'react-router'
import { ajaxPost } from '@framework/Services'
import { ExperienceEntity, LearningEntity, SkillEntity, SkillGroupEntity, SkillLevel, UserSkillEntity } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { Color } from "@framework/Basics/Color";

export namespace SkillClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(SkillGroupEntity, m => import('./Skills/SkillGroup')));
    Navigator.addSettings(new EntitySettings(SkillEntity, m => import('./Skills/Skill')));
    Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Skills/UserSkill')));
    Navigator.addSettings(new EntitySettings(ExperienceEntity, m => import('./Skills/Experience')));
    Navigator.addSettings(new EntitySettings(LearningEntity, m => import('./Skills/Learning')));

  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }


  export function skillLevelColor(skill: SkillLevel) {
    switch (skill) {
      case "Beginner": return "#ABEBC6";
      case "Intermediate": return "#F9E79F";
      case "Advanced": return "#F0B27A";
      case "Professional": return "#F5B7B1";
      case "Master": return "#D2B4DE";
      default: throw new Error("Unexpected value " + skill);
    }
  }

  export function skillLevelStyle(skill: SkillLevel): React.CSSProperties {
    var color = skillLevelColor(skill);
    return ({
      color: Color.parse(color).lerp(0.3, Color.Black).toString() ,
      backgroundColor: color,
      fontWeight: "bold"
    });
  }
}
