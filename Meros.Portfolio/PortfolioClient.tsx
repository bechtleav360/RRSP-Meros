import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { FunnelEntryEntity, PortfolioEntity } from './Meros.Portfolio'
import { Finder } from '../../Framework/Signum/React/Finder';
import { getStatusColor } from '../Meros.ProjectStatusReport/ProjectStatusReportClient'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ProjectProgressType } from '../Meros.Project/Meros.Project';

export namespace PortfolioClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.Portfolio", () => import("./Changelog"));

    Navigator.addSettings(new EntitySettings(PortfolioEntity, a => import('./Templates/Portfolio'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(FunnelEntryEntity, a => import('./Templates/FunnelEntry'), { modalSize: 'xl' }));

    Finder.formatRules.push({
      name: "ProjectProgressType",
      isApplicable: qt => qt.type.name == ProjectProgressType.typeName,
      formatter: qt => {
        return new Finder.CellFormatter((cell) => cell ? <div style={{ display: "inline-block", color: getStatusColor(cell) }}><FontAwesomeIcon icon={"circle"} /></div> : undefined, false, "centered-cell");      
      }
    });
  }
  
  export namespace API {
  }
}
