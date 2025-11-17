import * as React from 'react'
import { useParams } from 'react-router'
import { SearchControl } from '@framework/Search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { newLite } from '@framework/Reflection';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Navigator } from '@framework/Navigator';
import { ExpeditureEntity, ForecastEntity, RevenueEntity } from '../Meros.Financials';

export default function FinancialsPage(): React.JSX.Element {
  const params = useParams() as { projectId: string };
  var project = React.useMemo(() => newLite(ProjectEntity, params.projectId), [params.projectId]);

  Navigator.useFillToString(project);

  return (
    <div>
      <div>
        <h2 className="my-2"><FontAwesomeIcon aria-hidden={true} icon="users" color="lightblue" /></h2>
      </div>

      <SearchControl showTitle="h4" findOptions={{ queryName: RevenueEntity, filterOptions: [{ token: RevenueEntity.token(a => a.project), value: project }] }} />

      <SearchControl showTitle="h4" findOptions={{ queryName: ExpeditureEntity, filterOptions: [{ token: ExpeditureEntity.token(a => a.project), value: project }] }} />

      <SearchControl showTitle="h4" findOptions={{ queryName: ForecastEntity, filterOptions: [{ token: ForecastEntity.token(a => a.project), value: project }] }} />

    </div>
  );
}
