import { RouteObject } from 'react-router'
import { EntityOperationSettings, Operations } from '../../Framework/Signum/React/Operations';
import { StatusReportExtraOperation } from './Meros.PortfolioExt';

export namespace StatusReportExtraClient {

  export function start(options: { routes: RouteObject[] }): void {

    Operations.addSettings(new EntityOperationSettings(StatusReportExtraOperation.AddMilestoneToProjectStatusReport, {
      hideOnCanExecute: true
    }));

    Operations.addSettings(new EntityOperationSettings(StatusReportExtraOperation.AddRiskToProjectStatusReport, {
      isVisible: () => false
    }));
  }
}
