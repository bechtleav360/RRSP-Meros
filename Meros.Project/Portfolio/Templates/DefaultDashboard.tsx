import * as React from 'react'
import { useParams } from 'react-router-dom'
import { useAPI } from '@framework/Hooks'
import { JavascriptMessage, getToString, parseLite } from '@framework/Signum.Entities';
import DashboardView from '@extensions/Signum.Dashboard/View/DashboardView';
import { DashboardClient } from '@extensions/Signum.Dashboard/DashboardClient';
import { newLite } from '@framework/Reflection';
import { Navigator } from '@framework/Navigator';
import { DashboardEntity } from '@extensions/Signum.Dashboard/Signum.Dashboard';
import { PortfolioClient } from '../PortfolioClient';

export default function DefaultDashboard(): React.JSX.Element | null {
  const url = useParams() as { domainKey: string };

  const dashboard = useAPI(() => PortfolioClient.API.getDomainDashboard(url.domainKey), [url.domainKey]);
  const dashboardWithQueries = useAPI(signal => dashboard ? DashboardClient.API.get(newLite(DashboardEntity, dashboard.id!)) : null, [dashboard]);
  const entity = useAPI(() => Navigator.API.fetch(parseLite(url.domainKey)), [url.domainKey]);

  if (dashboard === undefined || dashboardWithQueries === undefined || entity === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  if (!dashboardWithQueries)
    return null;

  const cachedQueries = DashboardClient.toCachedQueries(dashboardWithQueries);

  return (
    <div className="sf-dashboard-page">
      <h1 className="display-6 h3">{getToString(entity)}</h1>
      <DashboardView         
        dashboard={dashboardWithQueries.dashboard} 
        cachedQueries={cachedQueries!}
        entity={entity} 
        deps={[]} 
        reload={() => {}} 
        hideEditButton={true} 
      />
    </div>
  );
}
