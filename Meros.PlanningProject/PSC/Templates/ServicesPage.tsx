import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Navigator } from '@framework/Navigator';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import GoalsPSC from './GoalsPSC';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IHasChanges } from '@framework/TypeContext';
import { getToString, Lite, parseLite } from '@framework/Signum.Entities';
import * as AppContext from "@framework/AppContext"
import { ServiceEntity } from '../Meros.PlanningProject.PSC';
import { EntityLink } from '../../../../Framework/Signum/React/Search';
import ServicesPSC from './ServicesPSC';

export default function ServicesPage(): React.JSX.Element | string {
  const params = useParams() as { key: string | undefined };

  var domain = React.useMemo(() => params.key ? parseLite(params.key) : null, [params.key]);  
  Navigator.useFillToString(domain);

  if (domain == null)
    return "Domain key is not defined";

  return (
    <div>
      <h4 className="mb-3 mt-2">
        <EntityLink lite={domain} inPlaceNavigation  />
        <FontAwesomeIcon aria-hidden={true} className='mx-2' icon='chevron-right' />
        {ServiceEntity.nicePluralName()}
      </h4>
      <ServicesPSC domain={domain as Lite<IDomainEntity>} />
    </div>
  );
}

