import * as React from 'react'
import { RouteObject } from 'react-router'
import { DashboardClient } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';

export namespace MyProjectsClient {

  export function start(options: { routes: RouteObject[] }): void {
    DashboardClient.Options.registerCustomPartRenderer(null, "MyProjects", () => import('./MyProjectsPart'), { withPanel: true });
    DashboardClient.Options.registerCustomPartRenderer(null, "MyProjectsMilestone", () => import('./MyProjectsMilestonePart'), { withPanel: true });
    DashboardClient.Options.registerCustomPartRenderer(null, "UserGreetings", () => import('./UserGreetingsPart'), { withPanel: true });
  }
}
