import * as React from "react";
import { RouteObject } from 'react-router';
import {
  CareerPathEntity, CareerPathStepEntity, CertificateEntity, CertificateOperation,
  ExperienceEntity,
  SkillEntity, SkillLiteModel, SkillOperation, SkillPermission, SkillState,
  TrainingEntity, TrainingOperation,
  UserCareerMixin, UserCertificateEntity, UserSkillEntity, UserSkillEvaluationOperation, UserTrainingEntity
} from './Meros.Career';
import { Navigator, EntitySettings } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { Finder } from "@framework/Finder";
import { SkillLevelTooltip, SkillLevelMaster, SkillLevelUser, SkillLevelUserSide } from "./Skills/SkillLevel";
import { EngineMessage, getMixin, Lite, Entity } from "@framework/Signum.Entities";
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import { EntityOperationSettings, Operations } from "@framework/Operations";
import { PropertyRoute, TypeContext } from "@framework/Lines";
import { ServiceError, ajaxPost } from "@framework/Services";
import MessageModal from "@framework/Modals/MessageModal";
import { useVersion } from "@framework/Hooks";
import { classes } from "@framework/Globals";
import { SearchValue, SearchValueController } from "@framework/Search";
import { Constructor } from "@framework/Constructor";
import { LinkButton } from '@framework/Basics/LinkButton';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { isPermissionAuthorized } from '@framework/AppContext';

export namespace SkillClient {

  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Skills/SkillMatrixPage")} /> });

    Constructor.registerConstructor(SkillEntity, props => SkillEntity.New({ numLevels: 5, ...props }));


    function getSkillClass(state: SkillState) {
      return state == "Rejected" ? "skill-rejected" :
        state == "Draft" ? "skill-draft" : undefined
    }

    Navigator.addSettings(new EntitySettings(SkillEntity, m => import('./Skills/Skill'), {
      autocompleteConstructor: "name",
      renderEntity: e => <span className={getSkillClass(e.state)}>{e.name}</span>,
      renderLite: e => SkillLiteModel.isInstance(e.model) ?
        <span className={getSkillClass(e.model.state)} title={e.model.state}>{e.model.name}</span> :
        typeof e.model == "string" ? e.model : EngineMessage.EntityWithType0AndId1NotFound.niceToString(e.EntityType, e.id),
    }));

    Finder.addSettings({
      queryName: SkillEntity,
      rowAttributes: (r, sc) => {
        const state = (r.entity?.model as SkillLiteModel)?.state;
        return state && { className: getSkillClass(state) };
      }
    })

    Finder.ButtonBarQuery.onButtonBarElements.push(ctx => {
      if (ctx.findOptions.queryKey != SkillEntity.typeName ||
        !isPermissionAuthorized(SkillPermission.ManageSkills))
        return undefined;

      return {
        button: (
          <button
            className="sf-query-button btn btn-warning"
            type="button"
            onClick={() => handleRejectSelectedSkillsFromButtonBar(ctx)}>
            <FontAwesomeIcon icon="ban" /> Reject All Selected Skills
          </button>
        )
      };
    });

    Finder.ButtonBarQuery.onButtonBarElements.push(ctx => {
      if (ctx.findOptions.queryKey != SkillEntity.typeName ||
        !isPermissionAuthorized(SkillPermission.ManageSkills))
        return undefined;

      return {
        button: (
          <button
            className="sf-query-button btn btn-danger"
            type="button"
            onClick={() => handleDeleteAllRejectedSkillsFromButtonBar(ctx)}>
            <FontAwesomeIcon icon="trash" /> Delete All Rejected Skills
          </button>
        )
      };
    });

    Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Skills/UserSkill'), { modalSize: "xl" }));
    Navigator.addSettings(new EntitySettings(ExperienceEntity, m => import('./Skills/Experience')));
    Navigator.addSettings(new EntitySettings(TrainingEntity, m => import('./Skills/Training'), { autocompleteConstructor: "name" }));
    Navigator.addSettings(new EntitySettings(UserTrainingEntity, m => import('./Skills/UserTraining')));
    Navigator.addSettings(new EntitySettings(CertificateEntity, m => import('./Skills/Certificate'), { autocompleteConstructor: "name" }));
    Navigator.addSettings(new EntitySettings(UserCertificateEntity, m => import('./Skills/UserCertificate')));


    function registerPropertyFormatterUserSkill(pr: PropertyRoute | undefined, forceReadOnly?: boolean) {

      Finder.registerPropertyFormatter(pr, new Finder.CellFormatter((val, ctx, cp) => {

        if (val == null) {
          if (pr && pr.member?.minPropertyAllowed == "None")
            return null;
        }

        var token = cp.column.token!;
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
    registerPropertyFormatterUserSkill(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromTalent), true);
    registerPropertyFormatterUserSkill(UserSkillEntity.tryPropertyRoute(a => a.skillLevelFromPrincipal));
    registerPropertyFormatterUserSkill(UserSkillEntity.tryPropertyRoute(a => a.newSkillLevel));


    Finder.registerPropertyFormatter(UserSkillEntity.tryPropertyRoute(a => a), new Finder.CellFormatter((val, ctx, cp) => {

      const token = cp.column.token!;
      var skill = token.parent != null && token.parent.key == "[Skill]" ? token.key.after("[").before("]") :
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

    var cellFormatterSkillLevel = new Finder.CellFormatter((val, ctx, cp) => {

      const token = cp.column.token!;
      const skill = token.fullKey.tryBetween("[Skill].[", "]");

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


    Finder.registerPropertyFormatter(CareerPathStepEntity.tryPropertyRoute(a => a.skillLevels[0].element.level), cellFormatterSkillLevel);

    Operations.addSettings(new EntityOperationSettings(SkillOperation.Accept, {
      hideOnCanExecute: true,
      icon: "check",
      color: "success"
    }));

    Operations.addSettings(new EntityOperationSettings(SkillOperation.Reject, {
      hideOnCanExecute: true,
      icon: "ban",
      color: "danger"
    }));

    Operations.addSettings(new EntityOperationSettings(SkillOperation.Rollback, {
      hideOnCanExecute: true,
      icon: "undo",
      color: "warning"
    }));

    Operations.addSettings(new EntityOperationSettings(TrainingOperation.ConvertInCertificate, {
      group: null,
      icon: "certificate",
      color: "warning",
      confirmMessage: eoc => true,
      onClick: eoc => {
        eoc.onConstructFromSuccess = async pack => {
          eoc.frame.onClose?.(undefined);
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
          eoc.frame.onClose?.(undefined);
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


    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishUserEvaluation, {
      icon: "check",
      color: "success",
      hideOnCanExecute: true,
      commonOnClick: async eoc => {
        try {
          await eoc.defaultClick();
        } catch (e) {
          if (await showMissingSkills(e))
            return;
        }
      },
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishPrincipalEvaluation, {
      icon: "check-double",
      color: "success",
      hideOnCanExecute: true,
      commonOnClick: async oc => {

        if (!(await SkillClient.principalEvaluationModal(await oc.getEntity())))
          return;

        try {
          await oc.defaultClick();
        } catch (e) {
          if (await showMissingSkills(e))
            return;
        }
      },
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.FinishEvaluationAlignment, {
      icon: "handshake",
      color: "success",
      hideOnCanExecute: true,
      commonOnClick: async oc => {

        if (!(await SkillClient.aligmentModal(await oc.getEntity())))
          return;

        try {
          await oc.defaultClick();
        } catch (e) {
          if (await showMissingSkills(e))
            return;
        }
      },
    }));

    Operations.addSettings(new EntityOperationSettings(UserSkillEvaluationOperation.RestartEvaluation, {
      icon: "undo",
      color: "warning",
      hideOnCanExecute: true,
    }));
  }

  async function handleRejectSelectedSkillsFromButtonBar(ctx: any) {
    const success = await rejectSelectedSkillsWithConfirmation(ctx);
    if (success) {
      await ctx.searchControl.dataChanged();
      await ctx.searchControl.doSearch({ force: true });
    }
  }

  async function handleDeleteAllRejectedSkillsFromButtonBar(ctx: any) {
    const success = await deleteAllRejectedSkillsWithConfirmation();
    if (success) {
      await ctx.searchControl.dataChanged();
      await ctx.searchControl.doSearch({ force: true });
    }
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

  export async function principalEvaluationModal(user: UserEntity): Promise<boolean> {
    const val = await MessageModal.show({
      style: "info",
      title: "Skill Evaluation Differences",
      message: <div>
        <MissingAndConflictsMessage user={user!} />
        <p>Continue?</p>
      </div>,
      buttons: "yes_cancel",
    });

    return val == "yes";
  }

  export async function aligmentModal(user: UserEntity): Promise<boolean> {
    const val = await MessageModal.show({
      style: "info",
      title: "Skill Evaluation Differences",
      message: <div>
        <p>There are <Conflicts user={user!} isAlignment={true} /></p>
        <p>Continue?</p>
      </div>,
      buttons: "yes_cancel",
    });

    return val == "yes";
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


  export namespace API {
    //export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    //  return ajaxPost({ url: "/api/planning/usersPlans" }, model);
    //}

    export function deleteAllRejectedSkills(): Promise<{ deletedCount: number }> {
      return ajaxPost({ url: "/api/career/deleteAllRejectedSkills" }, {});
    }

    export function rejectSelectedSkills(skillIds: number[]): Promise<RejectSelectedSkillsResponse> {
      return ajaxPost({ url: "/api/career/rejectSelectedSkills" }, skillIds);
    }
  }

  export interface RejectSelectedSkillsResponse {
    rejectedCount: number;
    unchangedSkills: Array<{ name: string; currentState: string }>;
  }

  export async function rejectSelectedSkillsWithConfirmation(ctx: any): Promise<boolean> {
    const selectedEntities = ctx.searchControl.getSelectedEntities();

    if (!selectedEntities || selectedEntities.length === 0) {
      await MessageModal.show({
        title: "No Skills Selected",
        message: "Please select at least one skill to reject.",
        buttons: "ok",
        icon: "info",
        style: "info"
      });
      return false;
    }

    const result = await MessageModal.show({
      title: "Reject Selected Skills",
      message: `Are you sure you want to reject ${selectedEntities.length} selected skill${selectedEntities.length !== 1 ? 's' : ''}? Only skills with status "Draft" will be changed to "Rejected". Skills with status "Accepted" will remain unchanged.`,
      buttons: "yes_no",
      icon: "warning",
      style: "warning"
    });

    if (result !== "yes")
      return false;

    try {
      const skillIds = selectedEntities.map((lite: Lite<Entity>) => lite.id as number);
      const response = await API.rejectSelectedSkills(skillIds);

      let message = `${response.rejectedCount} skill${response.rejectedCount !== 1 ? 's' : ''} rejected successfully.`;

      if (response.unchangedSkills.length > 0) {
        message += "\n\nThe following skills were not changed:";
      }

      await MessageModal.show({
        title: "Operation Complete",
        message: (
          <div>
            <p>{`${response.rejectedCount} skill${response.rejectedCount !== 1 ? 's' : ''} rejected successfully.`}</p>
            {response.unchangedSkills.length > 0 && (
              <>
                <p className="mt-3"><strong>The following skills were not changed:</strong></p>
                <ul>
                  {response.unchangedSkills.map((skill, i) => (
                    <li key={i}>
                      <strong>{skill.name}</strong> - Current state: {skill.currentState}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ),
        buttons: "ok",
        icon: response.unchangedSkills.length > 0 ? "info" : "success",
        style: response.unchangedSkills.length > 0 ? "info" : "success"
      });
      return true;
    } catch (e: any) {
      MessageModal.showError(e);
      return false;
    }
  }

  export async function deleteAllRejectedSkillsWithConfirmation(): Promise<boolean> {
    const result = await MessageModal.show({
      title: "Delete All Rejected Skills",
      message: "Are you sure you want to delete ALL rejected skills? This action cannot be undone.",
      buttons: "yes_no",
      icon: "warning",
      style: "warning"
    });

    if (result !== "yes")
      return false;

    try {
      const response = await API.deleteAllRejectedSkills();

      await MessageModal.show({
        title: "Success",
        message: `${response.deletedCount} rejected skill${response.deletedCount !== 1 ? 's' : ''} deleted successfully.`,
        buttons: "ok",
        icon: "success",
        style: "success"
      });
      return true;
    } catch (e: any) {
      MessageModal.showError(e);
      return false;
    }
  }
}



function MissingAndConflictsMessage(p: { user: UserEntity }) {

  const [version, updateVersion] = useVersion();

  return (<p>There are:
    <ul>
      <li>
        <MissingSkills user={p.user} version={version} onExplored={updateVersion} mandatory={false}
          onRender={(val, vsc) => val == null ? <span>…</span> :
            <LinkButton title="Missing skills" className={classes("badge rounded-pill", val == 0 ? "text-bg-light" : "text-bg-info")}
              onClick={vsc.handleClick}>{
                val == 0 ? `no missing skills` :
                  val == 1 ? `1 missing skill` :
                    val + ` missing skills`}</LinkButton>
          } /> from Principal <MissingSkills user={p.user} version={version} onExplored={updateVersion} mandatory={true}
            onRender={(val, vsc) => val == null ? <span>…</span> :
              val == 0 ? null :
                <span>(<LinkButton title="Mandatory skills" className={classes("badge rounded-pill", "text-bg-danger")}
                  onClick={vsc.handleClick}>{val + " mandatory"}</LinkButton>)</span>
            } />
      </li>
      <li><Conflicts user={p.user!} isAlignment={false} version={version} onExplored={updateVersion} /> between Principal and Talent</li>
    </ul>
  </p>
  );
}

function MissingSkills(p: {
  user: UserEntity,
  version?: number,
  mandatory?: boolean,
  onExplored?: () => void,
  onRender: (value: any | undefined, vsc: SearchValueController) => React.ReactElement | null
}): React.ReactElement {

  return <SearchValue isLink isBadge="MoreThanZero" deps={[p.version]} onExplored={p.onExplored} findOptions={{
    queryName: UserSkillEntity,
    filterOptions: [
      {
        token: UserSkillEntity.token(a => a.user),
        value: p.user
      },
      {
        token: UserSkillEntity.token(a => a.entity.talentAnswered),
        value: true
      },
      {
        token: UserSkillEntity.token(a => a.entity.principalAnswered),
        value: false
      },
      {
        groupOperation: "Or",
        filters: [
          {
            token: UserSkillEntity.token(a => a.entity.skill).expression<CareerPathEntity[]>("CareerPaths").any(),
            operation: "IsIn",
            value: getMixin(p.user, UserCareerMixin)?.careerPaths.map(a => a.element.careerPath).notNull(),
          },
          {
            token: UserSkillEntity.token(a => a.entity.skill.isGeneral),
            value: true,
          },
        ],
        pinned: {
          active: p.mandatory ? "Checkbox_Checked" : "Checkbox_Unchecked",
          label: "Only skills in Career Path",
          column: 1,
        }
      }
    ],
    columnOptionsMode: "Add",
    columnOptions: [
      { token: UserSkillEntity.token(a => a.entity.skillLevelFromTalent), displayName: "From Talent" },
      { token: UserSkillEntity.token(a => a.entity.skillLevelFromPrincipal), displayName: "From Principal" },
    ],
    pagination: { mode: "Paginate", elementsPerPage: 200 }
  }} onRender={p.onRender} />;
}

export function Conflicts(p: { user: UserEntity, isAlignment: boolean, version?: number, onExplored?: () => void }): React.ReactElement {
  return <SearchValue isLink isBadge="MoreThanZero"
    onExplored={p.onExplored}
    deps={[p.version]}
    badgeColor={p.isAlignment ? "danger" : "warning"} findOptions={{
      queryName: UserSkillEntity,
      filterOptions: [
        {
          token: UserSkillEntity.token(a => a.user),
          value: p.user
        },
        {
          token: UserSkillEntity.token(a => a.entity).expression("IsConflict"),
          value: true
        },
        p.isAlignment ? {
          token: UserSkillEntity.token(a => a.entity.newSkillLevel),
          value: null
        } : null,
      ],
      columnOptionsMode: "Add",
      columnOptions: [
        { token: UserSkillEntity.token(a => a.entity.skillLevelFromTalent), displayName: "From Talent" },
        { token: UserSkillEntity.token(a => a.entity.skillLevelFromPrincipal), displayName: "From Principal" },
        p.isAlignment ? { token: UserSkillEntity.token(a => a.entity.newSkillLevel), displayName: "New Level" } : null,
      ],
      pagination: { mode: "Paginate", elementsPerPage: 200 }
    }} onRender={(val, vsc) => val == null ? <span>…</span> :
      <LinkButton title="View Conflicts" className={classes("badge rounded-pill", val == 0 ? "text-bg-light" : p.isAlignment ? "text-bg-danger" : "text-bg-warning")}
        onClick={vsc.handleClick}>{
          val == 0 ? "no conflicts" :
            val == 1 ? "1 conflict" :
              val + " conflicts"}</LinkButton>
    } />;
}
