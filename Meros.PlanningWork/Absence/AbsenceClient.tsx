import { RouteObject } from 'react-router'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { AbsenceTimeEmailModel, AbsenceTimeEntity, AbsenceTimeOperation, AbsenceTimeState, TaskAbsenceMixin } from './Meros.PlanningWork.Absence';
import { TaskEntity } from '../../Meros.Tasks/Meros.Tasks';
import { CheckboxLine, FontAwesomeIcon } from '@framework/Lines';
import { EntityOperationSettings, Operations } from '@framework/Operations';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { Lite, toMList } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { MemberEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { getQueryKey } from '@framework/Reflection';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { DateTime } from 'luxon'
import { ajaxGet, ajaxPost } from '../../../Framework/Signum/React/Services';
import { AbsenceOverviewModel } from '../DayPlan/Meros.PlanningWork.DayPlan';

export namespace AbsenceClient {
  
  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/AbsenceOverview", element: <ImportComponent onImport={() => import("./AbsenceOverviewPage")} /> });
    Navigator.addSettings(new EntitySettings(AbsenceTimeEntity, m => import('./AbsenceTime')));
    Navigator.addSettings(new EntitySettings(AbsenceTimeEmailModel, m => import('./AbsenceTimeEmail')));  

    Navigator.getSettings(TaskEntity)!.overrideView((rep) => {
      rep.insertAfterLine(u => u.alwaysOnTop, ctx => [
        <CheckboxLine ctx={ctx.subCtx(TaskAbsenceMixin).subCtx(t => t.isBookableAsAbsenceTime)} inlineCheckbox="block" />
      ]);
    });


    Finder.addSettings({
      queryName: AbsenceTimeEntity,
      defaultFilters: [
        {
          pinned: { label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", row: 0, column: 0 },
          groupOperation: "And",
          filters: [
            { token: AbsenceTimeEntity.token(a => a.state), operation: 'DistinctTo', value: AbsenceTimeState.value("Deleted") },
            { token: AbsenceTimeEntity.token(a => a.endDate), operation: 'GreaterThanOrEqual', value: DateTime.now() }
          ]
        },
        {
          pinned: { label: () => ProjectMessage.OnlyForMe.niceToString(), active: "Checkbox_Checked", row: 0, column: 1 },
          token: AbsenceTimeEntity.token(a => a.user),
          value: AuthClient.currentUser()
        }
      ]
    });

    Operations.addSettings(new EntityOperationSettings(AbsenceTimeOperation.Delete, {
      color: "danger",
      icon: "trash"
    }));

    Operations.addSettings(new EntityOperationSettings(AbsenceTimeOperation.SendEmail, {
      hideOnCanExecute: true,
      icon: "envelope",
      onClick: async eoc => {
        var entity = await eoc.getEntity();

        var additionalRecipients = await getAdditionalRecipients(entity.user);

        Navigator.view(AbsenceTimeEmailModel.New({ user: entity.user, endDate: entity.endDate, additionalRecipients: toMList(additionalRecipients) }))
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

        if (scl == null || scl.props.queryDescription.queryKey != getQueryKey(MemberEntity))
          return false;

        return qt.key == "Present";
      },
      formatter: qt => {
        return new Finder.CellFormatter((cell) => <span><FontAwesomeIcon icon={cell ? "user-xmark" : "check"} title={cell} /></span>, false, "centered-cell");
      }
    });  

  }

  //Overriden in Starter
  export function getAdditionalRecipients(user: Lite<UserEntity>): Promise<Lite<UserEntity>[]> {
    return Promise.resolve([]);
  }

  export namespace API {
    export function getAbsenceEmailRecipients(): Promise<string[] | null> {
      return ajaxGet({ url: "/api/planning/getAbsenceEmailRecipients/" });
    }

    export function usersAbsences(model: AbsenceOverviewModel): Promise<{ [key: string]: Array<UserAbsence> }> {
      return ajaxPost({ url: "/api/planning/usersAbsences" }, model);
    }
  }
}

export interface UserAbsence {
  user: Lite<UserEntity>;
  date: string;
  isFullDay: boolean;
}

