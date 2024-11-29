import * as React from "react";
import { RouteObject } from 'react-router';
import { CareerPathEntity, CareerPathStepEntity, CertificateEntity, CertificateOperation, ExperienceEntity, PracticeEntity, SalaryRangeEntity, SkillEntity, SkillOperation, TrainingEntity, TrainingOperation, UserCertificateEntity, UserSkillEntity, UserSkillEvaluationOperation, UserTrainingEntity } from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { Finder } from "@framework/Finder";
import { SkillLevelTooltip, SkillLevelMaster, SkillLevelUser, SkillLevelUserSide } from "./Skills/SkillLevel";
import { Lite } from "@framework/Signum.Entities";
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import { CellOperationContext, ContextualOperationContext, EntityOperationContext, EntityOperationSettings, Operations } from "@framework/Operations";
import Experience from "./Skills/Experience";
import { PropertyRoute, TypeContext } from "@framework/Lines";
import { ServiceError } from "@framework/Services";
import MessageModal from "@framework/Modals/MessageModal";

export namespace SkillClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Navigator.addSettings(new EntitySettings(SkillEntity, m => import('./Skills/Skill'), {
      autocompleteConstructor: "name"
    }));
    Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Skills/UserSkill'), { modalSize: "xl" }));
    Navigator.addSettings(new EntitySettings(ExperienceEntity, m => import('./Skills/Experience')));
    Navigator.addSettings(new EntitySettings(TrainingEntity, m => import('./Skills/Training')));
    Navigator.addSettings(new EntitySettings(UserTrainingEntity, m => import('./Skills/UserTraining')));
    Navigator.addSettings(new EntitySettings(CertificateEntity, m => import('./Skills/Certificate')));
    Navigator.addSettings(new EntitySettings(UserCertificateEntity, m => import('./Skills/UserCertificate')));


    function registerPropertyFormatterUserSkill(pr: PropertyRoute | undefined, forceReadOnly?: boolean) {

      Finder.registerPropertyFormatter(pr, new Finder.CellFormatter((val, ctx, token) => {

        if (val == null) {
          if (pr && pr.member?.minPropertyAllowed == "None")
            return null;
        }

        var parentToken = token.parent?.fullKey ?? "Entity";

        var skill = ctx.searchControl?.tryGetRowValue<SkillEntity>(ctx.row, parentToken + ".Skill");
        var user = ctx.searchControl?.tryGetRowValue<UserEntity>(ctx.row, parentToken + ".User");
        var userSkill = ctx.searchControl?.tryGetRowValue<UserSkillEntity>(ctx.row, parentToken);

        return <SkillLevelUserSide
          level={val as number | null}
          pr={pr!}
          forceReadOnly={forceReadOnly}
          skill={skill?.value}
          user={user?.value}
          userSkill={userSkill?.value}
          refresh={() => ctx.searchControl?.doSearch({ keepSelected: true })}
        />;
      }, false));
    }

    registerPropertyFormatterUserSkill(UserSkillEntity.tryPropertyRoute(a => a.skillLevel), true);
    registerPropertyFormatterUserSkill(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromPrincipal));
    registerPropertyFormatterUserSkill(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromTalent), true);
    registerPropertyFormatterUserSkill(UserSkillEntity.tryPropertyRoute(a => a.newSkillLevel));

    
    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a), new Finder.CellFormatter((val, ctx, token) => {

      var skill = token.key.startsWith("UserSkill[") ? token.key.after("UserSkill[").before("]") :
        ctx.searchControl?.tryGetRowValue(ctx.row, UserSkillEntity.token(a => a.skill))?.value

      var cpCtx = ctx.searchControl?.props.ctx as TypeContext<any>;

      var practice = CareerPathEntity.isInstance(cpCtx?.value) ? cpCtx.value.relatedToPractice : null;

      return <SkillLevelUser
        refresh={() => ctx.searchControl?.doSearch({ keepSelected: true })}
        userSkill={UserSkillEntity.isLite(ctx.row.entity) ? ctx.row.entity : UserSkillEntity.isLite(val) ? val : null}
        skill={skill}
        user={ctx.row.entity as Lite<UserEntity> | undefined} 
        practice={practice}
      />;
    }, false));

    Finder.registerPropertyFormatter(TrainingEntity.tryPropertyRoute(a => a.skillLevels[0].element.level), new Finder.CellFormatter((val, ctx, token) => {

      var skill = ctx.searchControl?.tryGetRowValue(ctx.row, TrainingEntity.token(a => a.entity.skillLevels).element().append(a => a.skill));

      return val && <SkillLevelTooltip level={val} skill={skill?.value} practiceOrUser={null} />;

    }, false));

    var cellFormatterSalary = new Finder.CellFormatter((val, ctx, token) => {

      const skill = token.key.tryBetween("Skill[", "]");

      if (skill == null)
        return val;

      const cpCtx = ctx.searchControl?.props.ctx as TypeContext<any>;

      const practice = CareerPathEntity.isInstance(cpCtx?.value) ? cpCtx.value.relatedToPractice : null;

      return (
        <SkillLevelMaster
          refresh={() => ctx.searchControl?.doSearch({ keepSelected: true })}
          step={ctx.row.entity as Lite<CareerPathStepEntity> | undefined}
          value={val}
          token={token}
          skill={skill}
          practice={practice ?? null} />
      );
    }, false);


    Finder.registerPropertyFormatter(CareerPathStepEntity.tryPropertyRoute(a => a.skillLevels[0].element.level), cellFormatterSalary);

    Operations.addSettings(new EntityOperationSettings(SkillOperation.BackToDraft, {
      hideOnCanExecute: true,
      icon: "undo",
      color: "warning"
    }));

    Operations.addSettings(new EntityOperationSettings(SkillOperation.Publish, {
      hideOnCanExecute: true,
      icon: "circle-up",
      color: "success"
    }));

    Operations.addSettings(new EntityOperationSettings(TrainingOperation.ConvertInCertificate, {
      group: null,
      icon: "certificate",
      color: "warning",
      confirmMessage: eoc => true,
      onClick: eoc => {
        eoc.onConstructFromSuccess = async pack => {
          eoc.frame.onClose(undefined);
          await Navigator.view(pack!);
        };
        return eoc.defaultClick();
      },
      contextual: { onClick: coc => coc.defaultClick(), confirmMessage: eoc => true },
      contextualFromMany: { onClick: coc => coc.defaultClick(), confirmMessage: eoc => true },
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(CertificateOperation.ConvertInTraining, {
      group: null,
      icon: "graduation-cap",
      color: "warning",
      onClick: eoc => {
        eoc.onConstructFromSuccess = async pack => {
          eoc.frame.onClose(undefined);
          await Navigator.view(pack!);
        };
        return eoc.defaultClick();
      },
      contextual: { onClick: coc => coc.defaultClick() },
      contextualFromMany: { onClick: coc => coc.defaultClick() },
      hideOnCanExecute: true,
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.StartUserEvaluation, {
      icon: "flag-checkered",
      color: "success",
      hideOnCanExecute: true,
    }));

    async function onClickFinishEvaluation(eoc: EntityOperationContext<UserEntity> | ContextualOperationContext<UserEntity> | CellOperationContext<UserEntity>) {
      try {
        await eoc.defaultClick();
      } catch (e) {
        if (await showMissingSkills(e))
          return;
      }
    }


    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishUserEvaluation, {
      icon: "check",
      color: "success",
      hideOnCanExecute: true,
      commonOnClick: onClickFinishEvaluation,
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishPrincipalEvaluation, {
      icon: "check-double",
      color: "success",
      hideOnCanExecute: true,
      commonOnClick: onClickFinishEvaluation,
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishEvaluationAlignment, {
      icon: "handshake",
      color: "success",
      hideOnCanExecute: true,
      commonOnClick: onClickFinishEvaluation,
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
        token: SkillEntity.token(a => a.entity.isGeneral),
        value: true
      }],
      orderOptions: [{
        token: SkillEntity.token(a => a.entity.order),
        orderType: "Ascending",
      }]
    });
  }

  export function useGeneralSkillEntities(): SkillEntity[] | undefined {
    return Finder.useFetchEntities({
      queryName: SkillEntity,
      filterOptions: [{
        token: SkillEntity.token(a => a.entity.isGeneral),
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

export async function showMissingSkills(e: any): Promise<boolean> {

  if (!(e instanceof ServiceError && e.httpError.exceptionType == "Meros.Career.MissingSkillsException"))
    throw e;

  var lines = e.httpError.exceptionMessage!.split("\n");

  await MessageModal.show({
    title: "Missing skills",
    style: "warning",
    customIcon: "hand",
    message: <p>
      {lines.filter(a => !a.startsWith("*"))}
      <ul className="mt-4">
        {lines.filter(a => a.startsWith("* ")).map((a, i) => <li key={i}>{a.after("* ")}</li>)}
      </ul>
    </p>,
    buttons: "ok",
  });

  return true;
}
