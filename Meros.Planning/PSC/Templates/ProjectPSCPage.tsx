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
import { IHasChanges } from '@framework/TypeContext';
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal';
import { JavascriptMessage } from '@framework/Signum.Entities';

interface PSCItem {
  type: PSCType;
  view: (ref: React.Ref<IHasChanges>) => React.ReactElement;
}

export default function ProjectPSCPage(): React.JSX.Element | null {
  const params = useParams() as { projectId: string | undefined };
  const [hideNavbar, setHideNavbar] = React.useState(false);
  var ref = React.useRef<IHasChanges>(null);

  if (!params.projectId)
    return null;

  var project = newLite(ProjectEntity, params.projectId);

  const items = React.useMemo(() => {
    return softCast<PSCItem[]>([
      { type: PSCType.value('Goals'), view: ref => <ProjectGoals project={project} innerRef={ref} /> },
      { type: PSCType.value('Requirements'), view: ref => <ProjectRequirements project={project} innerRef={ref} /> },
      { type: PSCType.value('Assumptions'), view: ref => <ProjectAssumptions project={project} innerRef={ref} /> },
      { type: PSCType.value('Constraints'), view: ref => <ProjectConstrains project={project} innerRef={ref} /> },
      { type: PSCType.value('Deliverables'), view: ref => <ProjectDeliverables project={project} innerRef={ref} /> },
      { type: PSCType.value('Services'), view: ref => <ProjectServices project={project} innerRef={ref} /> },
      { type: PSCType.value('ChangeRequests'), view: ref => <ProjectChangeRequests project={project} innerRef={ref} /> },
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
              onClick={async () => {
                if (ref.current?.entityHasChanges && ref.current.entityHasChanges()) {
                  var val = await MessageModal.show({
                    style: "warning", title: JavascriptMessage.loseCurrentChanges.niceToString(),
                    message: JavascriptMessage.loseCurrentChanges.niceToString(),
                    buttons: "yes_cancel"
                  });

                  if (val == "cancel")
                    return;
                }

                setComponent(value.type);
              }}
            >
              {hideNavbar ? PSCType.niceToString(value.type)[0] : PSCType.niceToString(value.type)}
            </Nav.Link>)}
          </Nav>
        </div>}
      </div>
      <div style={{ marginLeft: 5, flexGrow: 1 }}>
        {component && items.get(component)?.view(ref)}
      </div>
    </div>
  );
}

