import * as React from 'react'
import { useParams } from 'react-router'
import { SearchControl, SearchValueLine } from '@framework/Search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { newLite } from '@framework/Reflection';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Navigator } from '@framework/Navigator';
import { ExpeditureEntity, ForecastEntity, RevenueEntity } from '../Meros.Financials';
import { StyleContext } from '../../../Framework/Signum/React/Lines';

export default function FinancialsPage(): React.JSX.Element {
  const params = useParams() as { projectId: string };
  var project = React.useMemo(() => newLite(ProjectEntity, params.projectId), [params.projectId]);

  Navigator.useFillToString(project);
  var sc = new StyleContext(undefined, { labelColumns: 4 });

  return (
    <div>
      <div>
        <h2 className="my-2"><FontAwesomeIcon aria-hidden={true} icon="users" color="lightblue" /></h2>
      </div>


      <div className="row">
        <div className="col-sm-4">
          <SearchValueLine ctx={sc} valueToken={RevenueEntity.token(a => a.amount).sum()} findOptions={{
            queryName: RevenueEntity,
            filterOptions: [{ token: RevenueEntity.token(a => a.project), value: project }],
          }} />
        </div>
        <div className="col-sm-4">
          <SearchValueLine ctx={sc} valueToken={ForecastEntity.token(a => a.amount).sum()} findOptions={{
            queryName: ForecastEntity,
            filterOptions: [{ token: ForecastEntity.token(a => a.project), value: project }],
          }} />
        </div>
        <div className="col-sm-4">
          <SearchValueLine ctx={sc} valueToken={ExpeditureEntity.token(a => a.amount).sum()} findOptions={{
            queryName: ExpeditureEntity,
            filterOptions: [{ token: ExpeditureEntity.token(a => a.project), value: project }],
          }} />
        </div>
      </div>
    </div>
  );
}
