import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Navigator } from '@framework/Navigator';
import { IDomainEntity } from '../../../Meros.Project/Meros.Project';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IHasChanges } from '@framework/TypeContext';
import { getToString, Lite, parseLite } from '@framework/Signum.Entities';
import * as AppContext from "@framework/AppContext"
import { ChangeRequestEntity } from '../Meros.PlanningProject.PSC';
import { EntityLink } from '../../../../Framework/Signum/React/Search';
import ChangeRequestsPSC from './ChangeRequestsPSC';


export default function ChangeRequestPage(): React.JSX.Element | string {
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
        {ChangeRequestEntity.nicePluralName()}
      </h4>
      <ChangeRequestsPSC domain={domain as Lite<IDomainEntity>} />
    </div>
  );
}

