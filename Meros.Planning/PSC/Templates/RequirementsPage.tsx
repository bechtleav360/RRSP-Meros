import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Navigator } from '@framework/Navigator';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import Goals from './Goals';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IHasChanges } from '@framework/TypeContext';
import { getToString, Lite, parseLite } from '@framework/Signum.Entities';
import * as AppContext from "@framework/AppContext"
import { EntityLink } from '../../../../Framework/Signum/React/Search';
import Requirements from './Requirements';
import { ProjectRequirementEntity } from '../Meros.Planning.PSC';

export default function RequirementsPage(): React.JSX.Element | string {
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
        {ProjectRequirementEntity.nicePluralName()}
      </h4>
      <Requirements domain={domain as Lite<IDomainEntity>} />
    </div>
  );
}

