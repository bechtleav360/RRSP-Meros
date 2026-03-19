import { RouteObject } from 'react-router'
import { EntityOperationSettings, Operations } from '@framework/Operations';
import { ProgramBusinessCaseEntity } from './Meros.PortfolioExt.ProgramBusinessCase';
import { SubsClient } from '@extensions/Signum.Toolbar/Subs/SubsClient';
import { Finder } from '@framework/Finder';
import { Constructor } from '@framework/Constructor';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';

export namespace ProgramBusinessCaseClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(ProgramBusinessCaseEntity, m => import('./ProgramBusinessCase')));


    SubsClient.registerSub(ProgramEntity, ProgramBusinessCaseEntity, prog => {
      return Finder.fetchLites({
        queryName: ProgramBusinessCaseEntity,
        filterOptions: [{ token: ProgramBusinessCaseEntity.token(bc => bc.program), value: prog }]
      }).then(list => {
        var bc = list.singleOrNull();
        if (bc)
          return Navigator.API.fetchEntityPack(bc);
        return Constructor.constructPack(ProgramBusinessCaseEntity, { program: prog });
      });
    });

  }
}
