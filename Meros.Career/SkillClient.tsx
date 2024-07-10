import * as React from "react";
import { RouteObject } from 'react-router';
import { ExperienceEntity, LearningEntity, PositionEntity, SalaryRangeEntity, SkillEntity, SkillGroupEntity, UserSkillEntity, UserSkillOperation } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { Finder } from "@framework/Finder";
import { StarLevelMaster, StarLevelRating, StarLevelUser } from "./Skills/StarLevel";
import { Lite } from "@framework/Signum.Entities";
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationSettings, Operations } from "@framework/Operations";

export namespace SkillClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(SkillGroupEntity, m => import('./Skills/SkillGroup')));
    Navigator.addSettings(new EntitySettings(SkillEntity, m => import('./Skills/Skill')));
    Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Skills/UserSkill')));
    Navigator.addSettings(new EntitySettings(ExperienceEntity, m => import('./Skills/Experience')));
    Navigator.addSettings(new EntitySettings(LearningEntity, m => import('./Skills/Learning')));


    var cellFormatterUserLevel = new Finder.CellFormatter((val, ctx, token) => {
      
      return val  && <StarLevelRating level={val}/>;

    }, false);

    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a.skillLevel), cellFormatterUserLevel);
    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromPrincipal), cellFormatterUserLevel);
    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromTalent), cellFormatterUserLevel);

    
    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a), new Finder.CellFormatter((val, ctx, token) => {

      var skill = token.key.startsWith("UserSkill[") ? token.key.after("UserSkill[").before("]") :
        ctx.searchControl?.tryGetRowValue(ctx.row, UserSkillEntity.token(a => a.skill))?.value

      return <StarLevelUser
        refresh={() => ctx.searchControl?.doSearch({ keepSelected: true })}
        userSkill={UserSkillEntity.isLite(ctx.row.entity) ? ctx.row.entity : UserSkillEntity.isLite(val) ? val : null}
        skill={skill}
        user={ctx.row.entity as Lite<UserEntity> | undefined} />;

    }, false));

    var cellFormatterSalary = new Finder.CellFormatter((val, ctx, token) => {
      return <StarLevelMaster
        refresh={() => ctx.searchControl?.doSearch({ keepSelected: true })}
        master={ctx.row.entity as Lite<SalaryRangeEntity> | Lite<PositionEntity> | undefined}
        value={val}
        token={token}
        skill={token.key.after("Skill[").before("]")} />;
    }, false);


    Finder.registerPropertyFormatter(SalaryRangeEntity.tryPropertyRoute(a => a.skillLevels[0].element.level), cellFormatterSalary);
    Finder.registerPropertyFormatter(PositionEntity.tryPropertyRoute(a => a.skillLevels[0].element.level), cellFormatterSalary);

    Operations.addSettings(new EntityOperationSettings(UserSkillOperation.FinishSkillEstimations, {
      icon: "tick",
      color: "success"
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillOperation.RestartSkillEstimation, {
      icon: "undo",
      color: "warning"
    }));
  }

  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }

  export function skillLevelColor(skill: number): string | undefined {
    switch (skill) {
      case 1: return "#9ee75d";
      case 2: return "#ffd600";
      case 3: return "#F0B27A";
      case 4: return "#EC7063";
      case 5: return "#9B59B6";
      default: undefined;
    }
  }
}
