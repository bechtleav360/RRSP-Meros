import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Navigator } from '@framework/Navigator';
import { IDomainEntity } from '../../../Meros.Project/Meros.Project';
import Goals from './Goals';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IHasChanges } from '@framework/TypeContext';
import { getToString, Lite, parseLite } from '@framework/Signum.Entities';
import * as AppContext from "@framework/AppContext"
import { GoalEntity } from '../Meros.Planning.PSC';
import { LinkButton } from '../../../../Framework/Signum/React/Basics/LinkButton';

export default function DomainGoalPage(): React.JSX.Element | string {
  const params = useParams() as { key: string | undefined };

  var ref = React.useRef<IHasChanges>(null);
  var domain = React.useMemo(() => params.key ? parseLite(params.key) : null, [params.key]);  

  Navigator.useFillToString(domain);

  if (domain == null)
    return "Domain key is not defined";

  return (
    <div>
      <div>
        <LinkButton
          title={undefined}
          onClick={e => {
          e.preventDefault();
          AppContext.navigate(Navigator.navigateRoute(domain!))
        }}>{getToString(domain)}</LinkButton>
        <FontAwesomeIcon aria-hidden={true} className='mx-2' icon='chevron-right' />
        {GoalEntity.nicePluralName()}
      </div>
      <div className='d-flex' style={{ overflowX: 'hidden' }}>
        <div style={{ paddingTop: 4, marginLeft: 5, flexGrow: 1 }}>
          <Goals domain={domain as Lite<IDomainEntity>} innerRef={ref} />
        </div>
      </div>
    </div>
  );
}

