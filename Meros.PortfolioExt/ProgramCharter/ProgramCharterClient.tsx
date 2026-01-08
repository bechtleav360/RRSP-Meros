import { RouteObject } from 'react-router'
import { EntityOperationSettings, Operations } from '@framework/Operations';
import { ProgramCharterEntity } from './Meros.PortfolioExt.ProgramCharter';
import { ProgramEntity } from '../../Meros.Project/Meros.Project';
import { SubsClient } from '@extensions/Signum.Toolbar/Subs/SubsClient';
import { Finder } from '@framework/Finder';
import { Constructor } from '@framework/Constructor';
import { EntitySettings, Navigator } from '@framework/Navigator';

export namespace ProgramCharterClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(ProgramCharterEntity, m => import('./ProgramCharter')));


    SubsClient.registerSub(ProgramEntity, ProgramCharterEntity, prog => {
      return Finder.fetchLites({
        queryName: ProgramCharterEntity,
        filterOptions: [{ token: ProgramCharterEntity.token(bc => bc.program), value: prog }]
      }).then(list => {
        var bc = list.singleOrNull();
        if (bc)
          return Navigator.API.fetchEntityPack(bc);
        return Constructor.constructPack(ProgramCharterEntity, { program: prog });
      });
    });
  }
}
