import { RouteObject } from 'react-router'
import { EntityOperationSettings, Operations } from '@framework/Operations';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { ImportComponent } from '@framework/ImportComponent';
import { ajaxGet } from '@framework/Services';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Lite, liteKey } from '@framework/Signum.Entities';
import { ProjectWorkPackageEntity, PlanLevel, ProjectPlanEntity } from '../../Meros.PlanningProject/WorkPackage/Meros.PlanningProject.WorkPackage';
import { MilestoneEntity } from '../../Meros.Protocol/Meros.Protocol';
import { DashboardClient } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio';

export namespace PlanOverviewClient {

  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/planOverview/:liteKey", element: <ImportComponent onImport={() => import("./PlanOverviewPage")} /> });

    DashboardClient.Options.registerCustomPartRenderer(ProjectEntity, "PlanPart", () => import("./PlanPart"), { withPanel: true });
    DashboardClient.Options.registerCustomPartRenderer(ProgramEntity, "PlanPart", () => import("./PlanPart"), { withPanel: true });
    DashboardClient.Options.registerCustomPartRenderer(PortfolioEntity, "PlanPart", () => import("./PlanPart"), { withPanel: true });
  }

  export namespace API {
    export function getPlanOverviewInfo(litekey: string, progressFromMilestones: boolean): Promise<PlanOverviewInfo[]> {
      return ajaxGet({ url: `/api/wp/getPlanOverviewInfo/${litekey}/${progressFromMilestones}` });
    }
  }
}

export interface PlanOverviewInfo {
  lite: Lite<ProjectEntity> | Lite<ProgramEntity> | Lite<PortfolioEntity> | Lite<ProjectWorkPackageEntity>;
  parent: Lite<ProjectEntity> | Lite<ProgramEntity> | Lite<PortfolioEntity> | Lite<ProjectWorkPackageEntity> | null;
  startDate: string;
  endDate: string;
  progress: number;
  level: PlanLevel;
  milestones: MilestoneEntity[];
  projectPlan: Lite<ProjectPlanEntity> | null;
  depth: number;
}

