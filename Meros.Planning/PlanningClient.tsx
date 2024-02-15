import * as React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as Operations from '@framework/Operations'
import * as Constructor from '@framework/Constructor'
import { Lite, getToString } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { classes } from '@framework/Globals';
import { CheckboxLine, FindOptionsAutocompleteConfig } from '@framework/Lines';
import { ajaxGet, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import { ImportComponent } from '@framework/ImportComponent'
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig'
import { AbsenceTimeEmailModel, AbsenceTimeEntity, AbsenceTimeOperation, AbsenceTimeState, DayPlanEntity, ProjectRASCIMatrixEntity, ProjectRASCIMatrixOperation, ProjectRoleEntity, RASCIMatrixTemplateEntity, RASCIMatrixTemplateOperation, ResourcePlanRequest, SkillGroupEntity, SkillSubGroupEntity, TaskAbsenceMixin, UserSkillEntity } from './Meros.Planning'
import { getAccessToken, getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { EntityOperationSettings } from '@framework/Operations'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { PlanningGroupEntity, ProjectEntity, ProjectMemberEntity, ProjectMessage } from '../Meros.Project/Meros.Project'
import { getQueryKey } from '@framework/Reflection'
import { registerChangeLogModule } from '@framework/Basics/ChangeLogClient'
import { currentUser } from '@extensions/Signum.Authorization/AuthClient'
import { TaskEntity } from '../Meros.Tasks/Meros.Tasks'
import { getProject } from '../Meros.Project/ProjectClient'
import { ProjectAssumptionEntity, ProjectConstrainEntity, ProjectGoalEntity, ProjectRequirementEntity, ProjectServiceEntity, ServiceEstimationModel } from './PSC/Meros.Planning.PSC'
import { WBSItemEntity } from './WBS/Meros.Planning.WBS'

export function start(options: { routes: RouteObject[] }) {

  registerChangeLogModule("Meros.Planning", () => import("./Changelog"));

  options.routes.push({ path: "/ResourcePlanning", element: <ImportComponent onImport={() => import("./Templates/ResourcePlanningPage")} /> });
  options.routes.push({ path: "/SkillMatrix", element: <ImportComponent onImport={() => import("./Templates/SkillMatrixPage")} /> });
  options.routes.push({ path: "/WorkLoad", element: <ImportComponent onImport={() => import("./Templates/WorkLoadPage")} /> });

  Navigator.addSettings(new EntitySettings(SkillGroupEntity, m => import('./Templates/SkillGroup'), { modalSize: "md" }));
  Navigator.addSettings(new EntitySettings(SkillSubGroupEntity, m => import('./Templates/SkillSubGroup'), { modalSize: "md" }));
  Navigator.addSettings(new EntitySettings(UserSkillEntity, m => import('./Templates/UserSkill'), { modalSize: "xl" }));
  Navigator.addSettings(new EntitySettings(AbsenceTimeEntity, m => import('./Templates/AbsenceTime')));
  Navigator.addSettings(new EntitySettings(AbsenceTimeEmailModel, m => import('./Templates/AbsenceTimeEmail')));  
  Navigator.addSettings(new EntitySettings(RASCIMatrixTemplateEntity, m => import('./Templates/RasciMatrixTemplate'), {modalSize: 'xl'}));
  Navigator.addSettings(new EntitySettings(ProjectRASCIMatrixEntity, m => import('./Templates/ProjectRasciMatrix'), {modalSize: 'xl'}));
  Navigator.addSettings(new EntitySettings(ProjectRoleEntity, m => import('./Templates/ProjectRole')));

  Navigator.addSettings(new EntitySettings(WBSItemEntity, m => import('./WBS/Templates/WBSItem')));

  Navigator.addSettings(new EntitySettings(ProjectGoalEntity, m => import('./PSC/Templates/ProjectGoal')));
  Navigator.addSettings(new EntitySettings(ProjectRequirementEntity, m => import('./PSC/Templates/ProjectRequirement')));
  Navigator.addSettings(new EntitySettings(ProjectConstrainEntity, m => import('./PSC/Templates/ProjectConstrain')));
  Navigator.addSettings(new EntitySettings(ProjectAssumptionEntity, m => import('./PSC/Templates/ProjectAssumption')));
  Navigator.addSettings(new EntitySettings(ProjectServiceEntity, m => import('./PSC/Templates/ProjectService')));
  Navigator.addSettings(new EntitySettings(ServiceEstimationModel, m => import('./PSC/Templates/ProjectServices'), { modalSize: 'sm' }));

  Constructor.registerConstructor(ProjectRASCIMatrixEntity, async props => {
    var template = await Finder.find<RASCIMatrixTemplateEntity>({queryName: RASCIMatrixTemplateEntity});
    if (template == null)
      return ProjectRASCIMatrixEntity.New({project: props?.project});

    return await Operations.API.constructFromLite(template, ProjectRASCIMatrixOperation.CreateFromTemplate, props?.project);
  });

  Navigator.getSettings(PlanningGroupEntity)!.autocomplete = (fo, showType) => {

    var acc = new FindOptionsAutocompleteConfig({
      ...fo ?? { queryName: PlanningGroupEntity },
      columnOptions: [{ token: PlanningGroupEntity.token(a => a.entity.users).count() }],
      columnOptionsMode: "ReplaceAll",
      includeDefaultFilters: true,
    }, {
      requiresInitialLoad: true,
      customRenderItem: (row, table, hl) => <span style={{ wordBreak: "break-all", whiteSpace: "nowrap" }} title={getToString(row.entity)}>
        <span className={classes("user-circle", "group", "me-1")} style={{ color: "white", backgroundColor: "#444" }} title={UserEntity.niceCount(row.columns[0] as number)}>
          {row.columns[0]}
        </span>
        {hl.highlight(getToString(row.entity))}
        {showType && <TypeBadge entity={row.entity!} />}
      </span>,
    });
    return acc;
  }
  
  Navigator.getSettings(TaskEntity)!.overrideView((rep) => {
    rep.insertAfterLine(u => u.alwaysOnTop, ctx => [
      <CheckboxLine ctx={ctx.subCtx(TaskAbsenceMixin).subCtx(t => t.isBookableAsAbsenceTime)} inlineCheckbox="block" />
    ]);
  });

  Operations.addSettings(new EntityOperationSettings(RASCIMatrixTemplateOperation.Clone, {
    color: "info",
    icon: "clone",
    isVisible: e => false,
    contextual: { isVisible: e => true}

  }));
 
  Finder.addSettings({
    queryName: AbsenceTimeEntity,
    defaultFilters: [
      {
        pinned: { label: ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", row:0, column: 0 },
        groupOperation: "And",
        filters: [
          { token: AbsenceTimeEntity.token(a => a.state), operation: 'DistinctTo', value: AbsenceTimeState.value("Deleted") },
          { token: AbsenceTimeEntity.token(a => a.endDate), operation: 'GreaterThanOrEqual', value: DateTime.now() }
        ]        
      },
      {
        pinned: { label: ProjectMessage.OnlyForMe.niceToString(), active: "Checkbox_Checked", row: 0, column: 1 },
        token: AbsenceTimeEntity.token(a => a.user),
        value: currentUser()
      }
    ]
  });

  Operations.addSettings(new EntityOperationSettings(AbsenceTimeOperation.Delete, {
    color: "danger",
    icon: "trash"
  }));

  Operations.addSettings(new Operations.EntityOperationSettings(AbsenceTimeOperation.SendEmail, {
    hideOnCanExecute: true,
    icon: "envelope",
    onClick: async eoc => {
      var entity = await eoc.getEntity();
      Navigator.view(AbsenceTimeEmailModel.New({ user: entity.user, endDate: entity.endDate }))
        .then(m => {
          if (m && m.accessToken) {
            Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, m)
              .then(() => Operations.notifySuccess());
          }
        })
    },
    contextual: {
      isVisible: () => false,
    },
    contextualFromMany: {
      isVisible: () => false,
    }
  }));

  Finder.formatRules.push({
    name: "PresentStatus",

    isApplicable: (qt, scl) => {
      if (qt == null)
        return false;

      if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(ProjectMemberEntity))
        return false;

      return qt.key == "Present";
    },
    formatter: qt => {
      return new Finder.CellFormatter((cell) => <span><FontAwesomeIcon icon={cell ? "user-xmark" : "check"} title={cell} /></span>, false, "centered-cell");
    }
  });  
}

export function syncOutlookEvents() {

  if (getMsalAccount() == null) {
    console.log("No MSAL account. Sync Outlook vacations skipped");
    return null;
  }

  getAccessToken()
    .then(at => API.syncOutlookVacations(at))
    .then(message => {
      console.log(message);
    });
}

export namespace API {
  export function usersPlans(model: ResourcePlanRequest): Promise<Array<DayPlanEntity>> {
    return ajaxPost({ url: "/api/planning/usersPlans" }, model);
  }

  export function savePlans(request: SavePlanRequest): Promise<void> {
    return ajaxPost({ url: "/api/planning/savePlans" }, request);
  }

  export function exportPlansToExcel(request: SavePlanRequest) {
    ajaxPostRaw({ url: "/api/planning/exportPlansToExcel" }, request)
      .then(response => saveFile(response));
  }

  export function syncOutlookVacations(token: string): Promise<string | null> {
    return ajaxPost({ url: `/api/planning/syncOutlookVacations` }, token);
  }

  export function getAbsenceEmailRecipients(): Promise<string[] | null> {
    return ajaxGet({ url: "/api/planning/getAbsenceEmailRecipients/" });
  }

  export function exportRASCIToExcel(projectRasci: Lite<ProjectRASCIMatrixEntity>) {
    ajaxPostRaw({ url: `/api/planning/exportRASCIToExcel` }, projectRasci)
      .then(response => saveFile(response));
  }
}

interface SavePlanRequest {
  model: ResourcePlanRequest;
  plans: Array<DayPlanEntity>;
}
