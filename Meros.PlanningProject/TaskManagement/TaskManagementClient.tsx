import { RouteObject } from 'react-router'
import { Navigator } from '@framework/Navigator';
import { ProtocolPointEntity, ProtocolPointTypeEntity } from '../../Meros.Protocol/Meros.Protocol';
import { AutoLine, FontAwesomeIcon, TypeContext } from '@framework/Lines';
import { useAPI } from '@framework/Hooks';
import { JavascriptMessage, Lite, getMixin } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { TaskEntity, TaskMessage, TaskState } from '../../Meros.Tasks/Meros.Tasks';
import { ProtocolClient } from '../../Meros.Protocol/ProtocolClient'
import { TasksClient } from '../../Meros.Tasks/TasksClient'
import { LinkButton } from '@framework/Basics/LinkButton';
import { ICreateTaskEntity } from '../../Meros.Project/Meros.Project';
import { ProjectWorkPackageEntity } from '../WorkPackage/Meros.PlanningProject.WorkPackage';
import { ProtocolPointTypeTaskMixin, TaskManagementOperation } from './Meros.PlanningProject.TaskManagement';
import { EntityOperationContext, EntityOperationSettings, Operations } from '../../../Framework/Signum/React/Operations';
import { OperationButton } from '../../../Framework/Signum/React/Operations/EntityOperations';
import { tryGetOperationInfo } from '@framework/Reflection';

export namespace TaskManagementClient {

  export function start(options: { routes: RouteObject[] }): void {
    ProtocolClient.Options.protocolPointTypeExtension = (pp) => <ProtocolPointTask protocolPoint={pp} />;
    TasksClient.TaskTypeIcon[ProtocolPointEntity.typeName] = <FontAwesomeIcon icon='messages' color='var(--bs-primary)' />;
    TasksClient.TaskTypeIcon[ProjectWorkPackageEntity.typeName] = <FontAwesomeIcon icon='chart-gantt' color='var(--bs-cyan)' />;
    
    Operations.addSettings(new EntityOperationSettings(TaskManagementOperation.UpdateRelatedTask, { isVisible: e => false }));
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

  return (<RelatedTask task={task} entity={pp} />);
}

export function CreatedTask(p: { entity: ICreateTaskEntity }): React.JSX.Element | string | null {
  const task = useAPI(() => p.entity.isNew ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: TaskEntity,
    filterOptions: [{ token: TaskEntity.token(t => t.entity.createdFrom), value: p.entity }]
  }).then(list => list?.firstOrNull()), [p.entity]);

  if (task === undefined)
    return JavascriptMessage.loading.niceToString();
  if (task === null)
    return null;
  return (<RelatedTask task={task} entity={p.entity} />);
}

function RelatedTask(p: { task: TaskEntity, entity: ICreateTaskEntity }) {
  return (<div>
    <LinkButton onClick={e => Navigator.view(p.task)} title={undefined}><small>{TaskEntity.niceName()}</small></LinkButton>
    <span className='rounded-circle border-1 ms-1' title={TaskState.niceToString(p.task.state)} style={{ display: 'inline-block', width: 10, height: 10, backgroundColor: taskStateToColor(p.task.state) }}></span>
    <LinkButton className='ms-1' onClick={e =>
      Operations.API.executeEntity(p.entity, TaskManagementOperation.UpdateRelatedTask).then(a => Operations.notifySuccess())}
      title={TaskMessage.SyncChangesToTask.niceToString()}><FontAwesomeIcon icon='arrows-rotate' /></LinkButton>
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
