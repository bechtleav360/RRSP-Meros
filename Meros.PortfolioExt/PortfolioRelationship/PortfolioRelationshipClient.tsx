import { RouteObject } from 'react-router'
import { EntityOperationSettings, Operations } from '@framework/Operations';
import { PortfolioRelationshipEntity } from './Meros.PortfolioExt.PortfolioRelationship';
import { EntitySettings, Navigator } from '@framework/Navigator';

export namespace PortfolioRelationshipClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(PortfolioRelationshipEntity, a => import('./PortfolioRelationship')));

  }
}
