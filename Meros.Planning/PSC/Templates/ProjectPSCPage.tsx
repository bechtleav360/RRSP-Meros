import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Nav } from 'react-bootstrap';
import { newLite } from '@framework/Reflection';
import { PSCMessage, PSCType } from '../Meros.Planning.PSC';
import { softCast } from '../../../../Framework/Signum/React/Globals';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import ProjectGoals from './ProjectGoals';
import ProjectRequirements from './ProjectRequirements';
import ProjectAssumptions from './ProjectAssumptions';
import ProjectConstrains from './ProjectConstraints';
import ProjectDeliverables from './ProjectDeliverables';
import { ProjectServices } from './ProjectServices';
import ProjectChangeRequests from './ProjectChangeRequests';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

interface PSCItem {
  type: PSCType;
  view: React.ReactElement;
}

export default function ProjectPSCPage(): React.JSX.Element | null {
  const params = useParams() as { projectId: string | undefined };
  const [hideNavbar, setHideNavbar] = React.useState(false);
  if (!params.projectId)
    return null;

  var project = newLite(ProjectEntity, params.projectId);

  const items = React.useMemo(() => {
    return softCast<PSCItem[]>([
      { type: PSCType.value('Goals'), view: <ProjectGoals project={project} innerRef={null} /> },
      { type: PSCType.value('Requirements'), view: <ProjectRequirements project={project} innerRef={null} /> },
      { type: PSCType.value('Assumptions'), view: <ProjectAssumptions project={project} innerRef={null} /> },
      { type: PSCType.value('Constraints'), view: <ProjectConstrains project={project} innerRef={null} /> },
      { type: PSCType.value('Deliverables'), view: <ProjectDeliverables project={project} innerRef={null} /> },
      { type: PSCType.value('Services'), view: <ProjectServices project={project} innerRef={null} /> },
      { type: PSCType.value('ChangeRequests'), view: <ProjectChangeRequests project={project} innerRef={null} /> },
    ]).toMap(i => i.type);
  }, []);

  const [component, setComponent] = React.useState<PSCType | undefined>(undefined);

  return (
    <div className='d-flex' style={{ overflowX: 'hidden' }}>
      <div style={{ borderRight: "1px solid lightgray" }}>
        <div className='d-flex'>
          <button className='btn btn-sm border-0' title={hideNavbar ? PSCMessage.Show.niceToString() : PSCMessage.Hide.niceToString()}
            onClick={e => {
              e.preventDefault();
              setHideNavbar(a => !a);
            }}>
            <FontAwesomeIcon icon={hideNavbar ? 'arrow-right-long-to-line' : 'arrow-left-long-to-line'} />
          </button>
        </div>
        {<div style={{ maxWidth: 200, textAlign: 'left' }}>
          <Nav className='flex-column'>
            {Array.from(items).map(([key, value]) => <Nav.Link key={value.type}
              style={{ backgroundColor: component == key ? 'lightblue' : undefined }}
              title={PSCType.niceToString(value.type)}
              active={component == key}
              onClick={() => setComponent(value.type)}>
              {hideNavbar ? PSCType.niceToString(value.type)[0] : PSCType.niceToString(value.type)}
            </Nav.Link>)}
          </Nav>
        </div>}
      </div>
      <div style={{ marginLeft: 5, flexGrow: 1 }}>
        {component && items.get(component)?.view}
      </div>
    </div>
  );
}

