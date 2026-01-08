import { RouteObject } from 'react-router'
import { Navigator } from '../../../Framework/Signum/React/Navigator';
import { ProtocolPointEntity, ProtocolPointTypeEntity } from '../../Meros.Protocol/Meros.Protocol';
import { AutoLine, FontAwesomeIcon } from '../../../Framework/Signum/React/Lines';
import { ProtocolPointTypeTaskMixin } from '../Meros.PlanningProject.TaskManagement';
import { useAPI } from '../../../Framework/Signum/React/Hooks';
import { JavascriptMessage, getMixin } from '@framework/Signum.Entities';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { TaskEntity, TaskState } from '../../Meros.Tasks/Meros.Tasks';
import { ProtocolClient } from '../../Meros.Protocol/ProtocolClient'
import { TasksClient } from '../../Meros.Tasks/TasksClient'
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';
import { ICreateTask } from '../../Meros.Project/Meros.Project';
import { ProjectWorkPackageEntity } from '../WorkPackage/Meros.PlanningProject.WorkPackage';

export namespace TaskManagementClient {

  export function start(options: { routes: RouteObject[] }): void {
    ProtocolClient.Options.protocolPointTypeExtension = (pp) => <ProtocolPointTask protocolPoint={pp} />;
    TasksClient.TaskTypeIcon[ProtocolPointEntity.typeName] = <FontAwesomeIcon icon='messages' color='var(--bs-primary)' />;
    TasksClient.TaskTypeIcon[ProjectWorkPackageEntity.typeName] = <FontAwesomeIcon icon='chart-gantt' color='var(--bs-cyan)' />;
  }
}

function ProtocolPointTask(p: { protocolPoint: ProtocolPointEntity }) {
  var pp = p.protocolPoint;
  var mixin = getMixin(pp.type, ProtocolPointTypeTaskMixin);
  const task = useAPI(() => pp.isNew || !mixin.createTask ? Promise.resolve(null) :
    Finder.fetchEntities({
      queryName: TaskEntity, filterOptions: [{ token: TaskEntity.token(t => t.entity.createdFrom).cast(ProtocolPointEntity).append(pp => pp.chainId), value: pp.chainId }]
    }).then(list => list?.firstOrNull()), [pp]);

  if (task === undefined)
    return JavascriptMessage.loading.niceToString();
  if (task === null)
    return null;
  return (<div>
    <LinkButton href='#' onClick={e => Navigator.view(task)} title={undefined}><small>{TaskEntity.niceName()}</small></LinkButton> <span className='rounded-circle border-1' title={TaskState.niceToString(task.state)} style={{ display: 'inline-block', width: 10, height: 10, backgroundColor: taskStateToColor(task.state) }}></span>
  </div>);
}

export function CreatedTask(p: { entity: ICreateTask }): React.JSX.Element | string | null {
  const task = useAPI(() => p.entity.isNew ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: TaskEntity,
    filterOptions: [{ token: TaskEntity.token(t => t.entity.createdFrom), value: p.entity }]
  }).then(list => list?.firstOrNull()), [p.entity]);

  if (task === undefined)
    return JavascriptMessage.loading.niceToString();
  if (task === null)
    return null;
  return (<div>
    <LinkButton href='#' onClick={e => Navigator.view(task)} title={undefined}><small>{TaskEntity.niceName()}</small></LinkButton> <span className='rounded-circle border-1' title={TaskState.niceToString(task.state)} style={{ display: 'inline-block', width: 10, height: 10, backgroundColor: taskStateToColor(task.state) }}></span>
  </div>);
}

function taskStateToColor(state: TaskState): string {
  switch (state) {
    case 'Open':
      return 'gray'; 
    case 'InProgress':
      return 'gold';
    case 'Done':
      return 'green';
    case 'Rejected':
      return 'red'; 
    case 'ArchivedDone':
      return 'blue'; 
    default:
      return 'black'; 
  }
}
