import * as React from 'react'
import { RouteObject } from 'react-router'
import { DashboardClient } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';
import { DomainRoleOptions } from '../../Meros.Project/ProjectClient';
import { BigValueClient } from '../../../Framework/Extensions/Signum.UserQueries/BigValueClient';
import UserGreetingsCustomMessage, { UserNameWithIcon } from './UserGreetingsCustomMessage';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';

export namespace MyProjectsClient {

  export function start(options: { routes: RouteObject[] }): void {
    DashboardClient.Options.registerCustomPartRenderer(null, "MyProjects", () => import('./MyProjects'), { withPanel: true });

    BigValueClient.registerCustomBigValue(ProjectEntity, "UserGreetings", {
      customValue: p => <UserNameWithIcon />,
      customMessage: p => <UserGreetingsCustomMessage />
    });
  }
}
