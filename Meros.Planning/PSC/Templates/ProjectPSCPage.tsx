import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Nav } from 'react-bootstrap';
import { newLite } from '@framework/Reflection';
import { Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { PSCMessage, PSCType } from '../Meros.Planning.PSC';
import { softCast } from '../../../../Framework/Signum/React/Globals';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import Goals from './Goals';
import ProjectRequirements from './ProjectRequirements';
import ProjectAssumptions from './ProjectAssumptions';
import ProjectConstrains from './ProjectConstraints';
import ProjectDeliverables from './ProjectDeliverables';
import { ProjectServices } from './ProjectServices';
import ProjectChangeRequests from './ProjectChangeRequests';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IHasChanges } from '@framework/TypeContext';
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal';
import { getToString, JavascriptMessage } from '@framework/Signum.Entities';
import * as AppContext from "@framework/AppContext"
import { LinkButton } from '../../../../Framework/Signum/React/Basics/LinkButton';

interface PSCItem {
  type: PSCType;
  view: (ref: React.Ref<IHasChanges>) => React.ReactElement;
}

export default function ProjectPSCPage(): React.JSX.Element | null | string {
  const params = useParams() as { projectId: string | undefined };
  const [hideNavbar, setHideNavbar] = React.useState(false);
  var ref = React.useRef<IHasChanges>(null);
  var project = newLite(ProjectEntity, params.projectId!);

  const projectName = Finder.useInDB(project, ProjectEntity.token(prj => prj.name));

  const items = React.useMemo(() => {
    return softCast<PSCItem[]>([
      { type: PSCType.value('Goals'), view: ref => <Goals domain={project} innerRef={ref} /> },
      { type: PSCType.value('Requirements'), view: ref => <ProjectRequirements project={project} innerRef={ref} /> },
      { type: PSCType.value('Assumptions'), view: ref => <ProjectAssumptions project={project} innerRef={ref} /> },
      { type: PSCType.value('Constraints'), view: ref => <ProjectConstrains project={project} innerRef={ref} /> },
      { type: PSCType.value('Deliverables'), view: ref => <ProjectDeliverables project={project} innerRef={ref} /> },
      { type: PSCType.value('Services'), view: ref => <ProjectServices project={project} innerRef={ref} /> },
      { type: PSCType.value('ChangeRequests'), view: ref => <ProjectChangeRequests project={project} innerRef={ref} /> },
    ]).toMap(i => i.type);
  }, []);

  const [component, setComponent] = React.useState<PSCType | undefined>(PSCType.value('Goals'));

  if (projectName === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <div>
        <LinkButton
          title={undefined}
          onClick={e => {
          e.preventDefault();
          AppContext.navigate(Navigator.navigateRoute(project))
        }}>{projectName}</LinkButton>
        <FontAwesomeIcon aria-hidden={true} className='mx-2' icon='chevron-right' />
        PSC
      </div>
      <div className='d-flex' style={{ overflowX: 'hidden' }}>
        <div>
          <div className='d-flex'>
            <button type="button" className='btn btn-sm border-0' title={hideNavbar ? PSCMessage.Show.niceToString() : PSCMessage.Hide.niceToString()}
              onClick={e => {
                e.preventDefault();
                setHideNavbar(a => !a);
              }}>
              <FontAwesomeIcon aria-hidden={true} icon={hideNavbar ? 'arrow-right-long-to-line' : 'arrow-left-long-to-line'} />
            </button>
          </div>
          {<div style={{ maxWidth: 200, textAlign: 'left' }}>
            <Nav className='flex-column' >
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
        <div style={{ paddingTop: 4, marginLeft: 5, flexGrow: 1 }}>
          {component && items.get(component)?.view(ref)}
        </div>
      </div>
    </div>
  );
}

