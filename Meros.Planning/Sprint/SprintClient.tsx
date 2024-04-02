import * as React from 'react'
import { RouteObject } from 'react-router'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations } from '@framework/Operations'
import { ProjectTeamEntity, SprintDayEntity, SprintEntity, SprintMessage, SprintOperation } from './Meros.Planning.Sprint';
import * as AppContext from "@framework/AppContext"
import { ProjectClient } from '../../Meros.Project/ProjectClient';
import { liteKey } from '@framework/Signum.Entities';
import { QueryString } from '../../../Framework/Signum/React/QueryString';

export namespace SprintClient {
  
  export function start(options: { routes: RouteObject[] }) {
  
    options.routes.push({ path: "/sprint/:projectId?", element: <ImportComponent onImport={() => import("./Templates/SprintViewerPage")} /> });
    Navigator.addSettings(new EntitySettings(SprintEntity, m => import('./Templates/Sprint')));
    Navigator.addSettings(new EntitySettings(SprintDayEntity, m => import('./Templates/SprintDay'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(ProjectTeamEntity, m => import('./Templates/ProjectTeam')));
  
    Finder.addSettings({
      queryName: SprintEntity,
      formatters: {
        "SprintChart": new Finder.CellFormatter((val, ctx) => val && <a href="#" onClick={e => AppContext.pushOrOpenInTab(`/sprint/${val}?${QueryString.stringify({ sprint: liteKey(ctx.row.entity!) })}`, e)}>{SprintMessage.SprintHUB.niceToString()} </a>, true)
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
