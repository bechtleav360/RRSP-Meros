import * as React from 'react'
import { RouteObject } from 'react-router'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations } from '@framework/Operations'
import * as AppContext from "@framework/AppContext"
import { ProjectClient } from '../../Meros.Project/ProjectClient';
import { liteKey } from '@framework/Signum.Entities';
import { QueryString } from '../../../Framework/Signum/React/QueryString';
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';
import { SprintDayEntity, SprintEntity, SprintMessage, SprintOperation, ProjectTeamEntity } from './Meros.PlanningWork.Sprint';

export namespace SprintClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    options.routes.push({ path: "/sprint/:projectId?", element: <ImportComponent onImport={() => import("./Templates/SprintViewerPage")} /> });
    Navigator.addSettings(new EntitySettings(SprintEntity, m => import('./Templates/Sprint')));
    Navigator.addSettings(new EntitySettings(SprintDayEntity, m => import('./Templates/SprintDay'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(ProjectTeamEntity, m => import('./Templates/ProjectTeam')));

    Finder.addSettings({
      queryName: SprintEntity,
      formatters: {
        "SprintChart": new Finder.CellFormatter((val, ctx) => val && <LinkButton title={undefined} onClick={e => AppContext.pushOrOpenInTab(`/sprint/${val}?${QueryString.stringify({ sprint: liteKey(ctx.row.entity!) })}`, e)}>{SprintMessage.SprintHUB.niceToString()} </LinkButton>, true)
      },
    });
  
    Constructor.registerConstructor(SprintEntity, async props => {
      var proj = props?.project ?? await ProjectClient.getProject()
  
      if (proj == null)
        return undefined;
  
      return await Operations.API.constructFromLite(proj, SprintOperation.CreateSprintFromProject);
    });
  
  }
}
