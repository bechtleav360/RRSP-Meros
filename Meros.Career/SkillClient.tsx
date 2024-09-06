import * as React from "react";
import { RouteObject } from 'react-router';
import { CareerPathLevelEntity, ExperienceEntity, LearningEntity, SalaryLevelEntity, SkillEntity, SkillGroupEntity, UserSkillEntity, UserSkillEvaluationOperation, UserSkillOperation } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { Finder } from "@framework/Finder";
import { SkillLevelRating, StarLevelMaster, LevelRating, SkillLevelUser } from "./Skills/SkillLevel";
import { Lite } from "@framework/Signum.Entities";
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationSettings, Operations } from "@framework/Operations";

export namespace SkillClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(SkillGroupEntity, m => import('./Skills/SkillGroup')));
    Navigator.addSettings(new EntitySettings(SkillEntity, m => import('./Skills/Skill')));
    Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Skills/UserSkill'), { modalSize: "xl" }));
    Navigator.addSettings(new EntitySettings(ExperienceEntity, m => import('./Skills/Experience')));
    Navigator.addSettings(new EntitySettings(LearningEntity, m => import('./Skills/Learning')));


    var cellFormatterUserLevel = new Finder.CellFormatter((val, ctx, token) => {

      var skill = ctx.searchControl?.tryGetRowValue(ctx.row, UserSkillEntity.token(a => a.skill));

      return val && <SkillLevelRating level={val} skill={skill?.value} />;

    }, false);

    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a.skillLevel), cellFormatterUserLevel);
    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromPrincipal), cellFormatterUserLevel);
    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromTalent), cellFormatterUserLevel);

    
    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a), new Finder.CellFormatter((val, ctx, token) => {

      var skill = token.key.startsWith("UserSkill[") ? token.key.after("UserSkill[").before("]") :
        ctx.searchControl?.tryGetRowValue(ctx.row, UserSkillEntity.token(a => a.skill))?.value

      return <SkillLevelUser
        refresh={() => ctx.searchControl?.doSearch({ keepSelected: true })}
        userSkill={UserSkillEntity.isLite(ctx.row.entity) ? ctx.row.entity : UserSkillEntity.isLite(val) ? val : null}
        skill={skill}
        user={ctx.row.entity as Lite<UserEntity> | undefined} />;

    }, false));

    var cellFormatterSalary = new Finder.CellFormatter((val, ctx, token) => {

      var skill = token.key.tryBetween("Skill[", "]");

      if (skill == null)
        return val;


      return (
        <StarLevelMaster
          refresh={() => ctx.searchControl?.doSearch({ keepSelected: true })}
          master={ctx.row.entity as Lite<SalaryLevelEntity> | Lite<CareerPathLevelEntity> | undefined}
          value={val}
          token={token}
          skill={skill} />
      );
    }, false);


    Finder.registerPropertyFormatter(SalaryLevelEntity.tryPropertyRoute(a => a.skillLevels[0].element.level), cellFormatterSalary);
    Finder.registerPropertyFormatter(CareerPathLevelEntity.tryPropertyRoute(a => a.skillLevels[0].element.level), cellFormatterSalary);

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.StartUserEvaluation, {
      icon: "flag-checkered",
      color: "success",
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishUserEvaluation, {
      icon: "check",
      color: "success",
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishPrincipalEvaluation, {
      icon: "check-double",
      color: "success",
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishAgreement, {
      icon: "handshake",
      color: "success",
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.RestartEvaluation, {
      icon: "undo",
      color: "warning",
      hideOnCanExecute: true,
    }));
  }

  export function useGeneralSkills(): Lite<SkillEntity>[] | undefined {
    return Finder.useFetchLites({
      queryName: SkillEntity,
      filterOptions: [{
        token: SkillEntity.token(a => a.entity.group.entity!.isGeneral),
        value: true
      }],
      orderOptions: [{
        token: SkillEntity.token(a => a.entity.order),
        orderType: "Ascending",
      }]
    });
  }


  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}
  }
}
