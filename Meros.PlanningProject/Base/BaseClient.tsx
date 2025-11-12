import * as React from 'react'
import { RouteObject } from 'react-router'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations } from '@framework/Operations'
import * as AppContext from "@framework/AppContext"
import { ProjectClient } from '../../Meros.Project/ProjectClient';
import { Lite, liteKey } from '@framework/Signum.Entities';
import { QueryString } from '../../../Framework/Signum/React/QueryString';
import { PlanningRoleEntity, ProjectTeamEntity } from './Meros.PlanningProject.Base';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';

export namespace BaseClient {
  
  export function start(options: { routes: RouteObject[] }): void {
    Navigator.addSettings(new EntitySettings(ProjectTeamEntity, m => import('./Templates/ProjectTeam')));
    Navigator.addSettings(new EntitySettings(PlanningRoleEntity, m => import('./Templates/PlanningRole')));
  }

  export let getWorkHoursPerDay: (users: Lite<UserEntity>[]) => Promise<Record<string, number>> = users => Promise.resolve({});
}
