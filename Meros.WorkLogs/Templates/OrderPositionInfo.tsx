import * as React from 'react'
import { useAPI } from '@framework/Hooks';
import { Lite, liteKey, getToString } from '@framework/Signum.Entities';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { toNumberFormat } from '@framework/Reflection';
import { EntityLink } from '@framework/Search';
import { OrderPositionEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { TaskEntity } from '../../Meros.Tasks/Meros.Tasks';
import { WorkLogsClient } from '../WorkLogsClient';
import { BillableBehaviour } from '../Scripts/Meros.WorkLogs.Scripts';
import { WorkLogMessage } from '../Meros.WorkLogs';

export interface OrderPositionInfoProps {
  orderPosition?: Lite<OrderPositionEntity> | null;
  task?: Lite<TaskEntity> | null;
  user?: Lite<UserEntity>;
  deps: any[];
}

export function OrderPositionInfo({ orderPosition, task, user, deps }: OrderPositionInfoProps): React.JSX.Element | null {

  const resp = useAPI(signal => orderPosition == null && task == null ? Promise.resolve(null) :
    WorkLogsClient.API.orderPositionInfo({ orderPosition: orderPosition!, task : task!, user }),
    [orderPosition, task, user, ...deps],
    { avoidReset: true });

  if (resp === null)
    return null;

  const formatter = toNumberFormat("0.00");

  return (
    <span>
      {resp == null ? "…" :
        resp.behaviour != "Workable" ? <span className={resp.behaviour == "NotWorkable" ? "text-danger" : undefined}>{BillableBehaviour.niceToString(resp.behaviour)}</span> :
          resp.orderPositions?.map(e => <React.Fragment key={liteKey(e.orderPosition)} >
            <EntityLink 
              className={
                e.maxTime == null || e.consumedTime! < e.maxTime * 0.8 ? "text-success" :
                  e.consumedTime! < e.maxTime ? "text-warning" : "text-danger"}
             title={getToString(e.orderPosition)} lite={e.orderPosition} style={{ color: "inherit" }}>
              {e.maxTime == null ? WorkLogMessage.Consumed0.niceToString(formatter.format(e.consumedTime!)) :
                WorkLogMessage.Consumed0From12Remaining.niceToString(
                  formatter.format(e.consumedTime!),
                  formatter.format(e.maxTime),
                  formatter.format(e.maxTime - e.consumedTime!))
                }
              
            </EntityLink>
            {e.orderConsumedPercentage != null && <br />}
            {e.orderConsumedPercentage != null && <EntityLink className={
              e.orderConsumedPercentage < 0.8 ? "text-success" :
                e.orderConsumedPercentage < 1 ? "text-warning" : "text-danger"} title={getToString(e.order)} lite={e.order} style={{ color: "inherit" }}>
                {WorkLogMessage.OrderConsumed0Percent.niceToString(toNumberFormat("P2").format(e.orderConsumedPercentage))}
              </EntityLink>}
            <br />
            </React.Fragment>)
      }
    </span >
  );
}
