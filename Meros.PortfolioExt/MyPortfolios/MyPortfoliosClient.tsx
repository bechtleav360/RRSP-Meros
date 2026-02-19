import * as React from 'react'
import { RouteObject } from 'react-router'
import { DashboardClient } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';

export namespace MyPortfoliosClient {

  export function start(options: { routes: RouteObject[] }): void {
    DashboardClient.Options.registerCustomPartRenderer(null, "MyPortfolios", () => import('./MyPortfoliosPart'), { withPanel: true });
    DashboardClient.Options.registerCustomPartRenderer(null, "MyPortfoliosMilestone", () => import('./MyPortfoliosMilestonePart'), { withPanel: true });
  }
}
