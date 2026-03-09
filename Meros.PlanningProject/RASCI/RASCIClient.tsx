import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { EntityOperationContext, EntityOperationSettings, Operations } from '@framework/Operations'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Finder } from '@framework/Finder';
import { SubsClient } from '../../../Framework/Extensions/Signum.Toolbar/Subs/SubsClient';
import { RASCIMatrixEntity, RASCIMatrixOperation, RASCIMatrixTemplateEntity, RASCIMatrixTemplateOperation, RASCIRoleEntity } from './Meros.PlanningProject.RASCI';
import { Constructor } from '@framework/Constructor';
import { ajaxPostRaw, saveFile } from '@framework/Services';
import { Lite, liteKey } from '@framework/Signum.Entities';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';
import * as AppContext from "@framework/AppContext";

export namespace RASCIClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(RASCIMatrixTemplateEntity, m => import('./Templates/RASCIMatrixTemplate'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(RASCIMatrixEntity, m => import('./Templates/RASCIMatrix'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(RASCIRoleEntity, m => import('./Templates/RASCIRole')));


    SubsClient.registerSub(ProjectEntity, RASCIMatrixEntity, proj => {
      return Finder.fetchLites({
        queryName: RASCIMatrixEntity,
        filterOptions: [{ token: RASCIMatrixEntity.token(rm => rm.domain), value: proj }]
      }).then(list => {
        var rm = list.singleOrNull();
        if (rm)
          return Navigator.API.fetchEntityPack(rm);
        return Constructor.constructPack(RASCIMatrixEntity, { domain: proj });
      });
    });

    SubsClient.registerSub(ProgramEntity, RASCIMatrixEntity, prog => {
      return Finder.fetchLites({
        queryName: RASCIMatrixEntity,
        filterOptions: [{ token: RASCIMatrixEntity.token(rm => rm.domain), value: prog }]
      }).then(list => {
        var rm = list.singleOrNull();
        if (rm)
          return Navigator.API.fetchEntityPack(rm);
        return Constructor.constructPack(RASCIMatrixEntity, { domain: prog });
      });
    });

    Constructor.registerConstructor(RASCIMatrixEntity, async props => {
      var template = await Finder.find<RASCIMatrixTemplateEntity>({ queryName: RASCIMatrixTemplateEntity });
      if (template == null)
        return RASCIMatrixEntity.New({ domain: props?.domain });

      return await Operations.API.constructFromLite(template, RASCIMatrixOperation.CreateFromTemplate, props?.domain);
    });

    Operations.addSettings(new EntityOperationSettings(RASCIMatrixTemplateOperation.Clone, {
      color: "info",
      icon: "clone",
      isVisible: e => false,
      contextual: { isVisible: e => true }

    }));

    Operations.addSettings(new EntityOperationSettings(RASCIMatrixOperation.Delete, {
      onClick: async (eoc: EntityOperationContext<RASCIMatrixEntity>) => {
        const domain = eoc.entity.domain;
        await eoc.defaultClick();
        AppContext.navigate(`/defaultDashboard/${liteKey(domain)}`);
      }
    }));
  }

  export namespace API {
    export function exportRASCIToExcel(projectRasci: Lite<RASCIMatrixEntity>): Promise<void> {
      return ajaxPostRaw({ url: `/api/planning/exportRASCIToExcel` }, projectRasci)
        .then(response => saveFile(response));
    }
  }  
}
