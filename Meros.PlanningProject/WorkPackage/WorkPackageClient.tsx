import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { EventEntity, PlanBaselineEntity, PlanLevelColorConfigEntity, ProjectPlanEntity, ProjectWorkPackageEntity, ProjectWorkPackageOperation, ProjectWorkPackageTemplateEntity, WorkPackageImportModel, WorkPackageImportResultModel, WorkPackageMessage } from './Meros.PlanningProject.WorkPackage';
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { Lite, liteKey } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { ajaxPost, ajaxPostRaw, saveFile } from '../../../Framework/Signum/React/Services';
import * as AppContext from "@framework/AppContext"
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';
import { MilestoneEntity } from '../../Meros.Protocol/Meros.Protocol';
import { SearchControl } from '../../../Framework/Signum/React/Search';

export namespace WorkPackageClient {

  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/projectPlanner/:projectKey/:projectPlanId?", element: <ImportComponent onImport={() => import("./Templates/ProjectPlannerPage")} /> });

    Navigator.addSettings(new EntitySettings(ProjectWorkPackageEntity, m => import('./Templates/ProjectWorkPackage'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(ProjectWorkPackageTemplateEntity, m => import('./Templates/ProjectWorkPackageTemplate')));
    Navigator.addSettings(new EntitySettings(ProjectPlanEntity, m => import('./Templates/ProjectPlan')));
    Navigator.addSettings(new EntitySettings(PlanBaselineEntity, m => import('./Templates/PlanBaseline'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(WorkPackageImportModel, m => import('./Templates/WorkPackageImportModel'), { modalSize: 'md' }));
    Navigator.addSettings(new EntitySettings(PlanLevelColorConfigEntity, m => import('./Templates/PlanLevelColorConfig'), { modalSize: 'md' }));

    Navigator.addSettings(new EntitySettings(EventEntity, m => import('./Templates/Event')));

    Finder.addSettings({
      queryName: EventEntity,
      hiddenColumns: [
        { token: EventEntity.token(a => a.project) },
        { token: EventEntity.token(a => a.project.entity?.enableEncryption) }
      ],
    });

    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Generate, {
      icon: 'gear',
      color: 'warning'
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.CreateSibling, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.UpdateManualByEffort, { isVisible: e => false }));
    Operations.addSettings(new EntityOperationSettings(ProjectWorkPackageOperation.Move, { isVisible: e => false }));

    Finder.addSettings({
      queryName: ProjectPlanEntity,
      formatters: {
        "Plan": new Finder.CellFormatter((val, ctx) => {
          var project = ctx.row.columns[ctx.columns.indexOf('Project')];
          return (
            val && project && <LinkButton title={undefined} onClick={e => AppContext.pushOrOpenInTab(`/projectPlanner/${liteKey(project)}/${val}`, e)}>Plan </LinkButton>
          );
        }, true)
      },
    });

    Navigator.getSettings(MilestoneEntity)!.overrideView(vr => {
      if (vr.ctx.value.isNew)
        return;
      vr.insertAfterLine(m => m.description, ctx => [
        <div className='mt-2' >
          <SearchControl
            showTitle='h5'
            create={false}
            showHeader={false}
            hideFullScreenButton
            showFooter={false}
            findOptions={{
              queryName: ProjectWorkPackageEntity,
              filterOptions: [{ token: ProjectWorkPackageEntity.token(wp => wp.entity.milestone), value: ctx.value, frozen: true }]
            }}
          />
        </div>]);
    });
  }

  export namespace API {
    export function exportWorkPackagesToExcel(projectPlan: Lite<ProjectPlanEntity>): void {
      ajaxPostRaw({ url: `/api/wp/exportWorkPackagesToExcel` }, projectPlan)
        .then(response => saveFile(response));
    }

    export function importFromExcel(model: WorkPackageImportModel): Promise<WorkPackageImportResultModel> {
      return ajaxPost({ url: `/api/wp/importFromExcel` }, model);
    }
  }
}

