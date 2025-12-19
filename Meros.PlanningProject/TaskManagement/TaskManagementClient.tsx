import * as React from 'react'
import { RouteObject } from 'react-router'
import { DashboardClient } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';
import { Navigator } from '../../../Framework/Signum/React/Navigator';
import { ProtocolPointTypeEntity } from '../../Meros.Protocol/Meros.Protocol';
import { AutoLine } from '../../../Framework/Signum/React/Lines';
import { ProtocolPointTypeTaskMixin } from '../Meros.PlanningProject.TaskManagement';

export namespace TaskManagementClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.getSettings(ProtocolPointTypeEntity)!.overrideView(vr => {
      vr.insertAfterLine(p => p.requiresDate, ctx => [<AutoLine ctx={vr.ctx.subCtx(ProtocolPointTypeTaskMixin).subCtx(p => p.createTask)} />]);
    });
  }
}
