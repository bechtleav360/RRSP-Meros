import * as React from 'react'
import { RouteObject } from 'react-router'
import { DashboardClient } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';

export namespace MyProgramsClient {

  export function start(options: { routes: RouteObject[] }): void {
    DashboardClient.Options.registerCustomPartRenderer(null, "MyPrograms", () => import('./MyProgramsPart'), { withPanel: true });
    DashboardClient.Options.registerCustomPartRenderer(null, "MyProgramsMilestone", () => import('./MyProgramsMilestonePart'), { withPanel: true });
  }
}
