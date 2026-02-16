import * as React from 'react'
import { CheckboxLine,
TypeContext } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { IDomainEntity, ProjectEntity, ProjectMessage, ProjectTab } from '../../Meros.Project/Meros.Project';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { OrderPositionEntity, OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { BillingScriptEntity } from '../Scripts/Meros.WorkLogs.Scripts';
import { DomainWorkLogMixin,
WorkLogEntity } from '../Meros.WorkLogs';
import { Navigator } from '@framework/Navigator';
import { getMixin,
toLite } from '@framework/Signum.Entities';

export default function DomainWorkLog(p: { ctx: TypeContext<IDomainEntity> }): React.JSX.Element {
  var ctx = p.ctx;

  return (<fieldset>
    <legend>{ProjectTab.niceToString("Billing")}</legend>
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: CustomerEntity, filterOptions: [{ token: CustomerEntity.token(e => e.entity).expression<IDomainEntity[]>("Domains").any(), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{ queryName: OrderProjectEntity, filterOptions: [{ token: OrderProjectEntity.token(e => e.entity.domains).any(), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]} create
      findOptions={{ queryName: OrderPositionEntity, filterOptions: [{ token: OrderPositionEntity.token(a => a.order.entity!.domains).any(), value: ctx.value }] }}
      onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
    />
    {BillingScriptEntity.tryTypeInfo() &&
      <SearchValueLine ctx={ctx} valueToken={ProjectEntity.token(a => a.entity).expression<BillingScriptEntity>("BillingScript")} deps={[ctx.frame?.refreshCount]}
        onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
        create="ifNull"
        onCreate={() => Navigator.view(BillingScriptEntity.New({ domain: toLite(ctx.value) }))}
      />
    }
    <SearchValueLine ctx={ctx} deps={[ctx.frame?.refreshCount]}
      findOptions={{
        queryName: WorkLogEntity,
        includeDefaultFilters: false,
        filterOptions: [{ token: WorkLogEntity.token(a => a.task!.entity!.domain), value: ctx.value }]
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
          { token: WorkLogEntity.token(a => a.task!.entity!.domain), value: ctx.value },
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
          { token: WorkLogEntity.token(a => a.task!.entity!.domain), value: ctx.value },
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

export function DomainWorkLogOption(p: { ctx: TypeContext<IDomainEntity> }): React.JSX.Element {
  var ctx = p.ctx;

  return (
    <div>
      <CheckboxLine ctx={ctx.subCtx(DomainWorkLogMixin).subCtx(p => p.alignNewWorklogsToSlotsOf15Mins)} inlineCheckbox="block" />
      <CheckboxLine ctx={ctx.subCtx(DomainWorkLogMixin).subCtx(p => p.allowCreateWorkLogOnArchivedTask)} inlineCheckbox="block" />
      <CheckboxLine ctx={ctx.subCtx(DomainWorkLogMixin).subCtx(p => p.workLogCommentMandatory)} inlineCheckbox="block" />
    </div>
  );
}
