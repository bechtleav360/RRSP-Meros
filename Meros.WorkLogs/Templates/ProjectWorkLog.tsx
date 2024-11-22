import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { OrderPositionEntity, OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { BillingScriptEntity } from '../Scripts/Meros.WorkLogs.Scripts';
import { WorkLogEntity } from '../Meros.WorkLogs';

export default function ProjectWorkLog(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{ProjectMessage.Billing.niceToString()}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: CustomerEntity, filterOptions: [{ token: CustomerEntity.token(e => e.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: OrderProjectEntity, filterOptions: [{ token: OrderProjectEntity.token(e => e.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create
      findOptions={{ queryName: OrderPositionEntity, filterOptions: [{ token: OrderPositionEntity.token(a => a.order.entity!.projects).any(), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    {BillingScriptEntity.tryTypeInfo() &&
      <SearchValueLine ctx={ctx} valueToken={ProjectEntity.token(a => a.entity).expression<BillingScriptEntity>("BillingScript")} deps={[ctx.frame?.refreshCount]}
        onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
      />
    }
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{
        queryName: WorkLogEntity,
        includeDefaultFilters: false,
        filterOptions: [{ token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value }]
      }}
      valueToken={WorkLogEntity.token(a => a.duration).sum()}
      label={WorkLogEntity.tryTypeInfo()?.nicePluralName}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{
        queryName: WorkLogEntity,
        includeDefaultFilters: false,
        filterOptions: [
          { token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value },
          { token: WorkLogEntity.token(a => a.entity.billable), operation: "DistinctTo", value: null },
        ]
      }}
      valueToken={WorkLogEntity.token(a => a.duration).sum()}
      label={ProjectMessage.WorklogsWithOrderPosition.niceToString()}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{
        queryName: WorkLogEntity,
        includeDefaultFilters: false,
        filterOptions: [
          { token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value },
          { token: WorkLogEntity.token(a => a.entity.billable), value: null },
        ]
      }}
      valueToken={WorkLogEntity.token(a => a.duration).sum()}
      label={ProjectMessage.WorklogsWithoutOrderPosition.niceToString()}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
  </fieldset>
  );
}
