import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityStrip } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { Constructor } from '@framework/Constructor';
import { Navigator } from '@framework/Navigator';
import { getToString, Lite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { groupLabelsByType, LabelWithNullType, MatchMessage, MatchResult, WorkLogLabelsFilterOptions } from './BillingScript';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { BillableUserGroupEntity, BillingRuleEntity, BillingRuleMessage, BillingScriptEntity } from '../Meros.WorkLogs.Scripts';
import { TaskLabelEntity, TaskEntity } from '../../../Meros.Tasks/Meros.Tasks';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { WorkLogEntity } from '../../Meros.WorkLogs';
import { OrderPositionEntity } from '../../../Meros.Project/Orders/Meros.Project.Orders';

export default function BillingRule(p: { ctx: TypeContext<BillingRuleEntity>, matchResult?: MatchResult, onForceUpdate?: () => void, autoFocus?: boolean }): React.JSX.Element {

  function forceUpdate() {

    p.ctx.frame?.frameComponent.forceUpdate();
    p.onForceUpdate?.();
  }

  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  var domain = Finder.useInDB(ctx.value.billingScript, BillingScriptEntity.token(bs => bs.domain), [ctx.value.billingScript]);
  return (
    <div>
      <h4>{BillingRuleMessage.Conditions.niceToString()}</h4>
      <div className="row">
        <div className="col-sm-4">
          <EntityStrip ctx={ctx.subCtx(w => w.ifLabels)}
            vertical
            groupElementsBy={groupLabelsByType}
            renderGroupTitle={(a, i) => <div style={{ height: 20 }}>{a.startsWith(LabelWithNullType) ? "" : a} <MatchMessage result={p.matchResult?.match.labels[i!]} label={a.startsWith(LabelWithNullType) ? "" : " "} /></div>}
            onChange={forceUpdate}
            findOptions={{
              queryName: TaskLabelEntity,
              filterOptions: [{ token: TaskLabelEntity.token(a => a.domain), value: domain }],
              orderOptions: [{
                token: TaskLabelEntity.token(a => a.name),
                orderType: "Ascending"
              }]
            }} />
        </div>
        <div className="col-sm-4">
          <AutoFocus delay={600} disabled={!p.autoFocus}>
          <EntityLine ctx={ctx.subCtx(w => w.ifTask)}
            helpText={<MatchMessage result={p.matchResult?.match.task} />}
            onChange={forceUpdate}
            findOptions={{
              queryName: TaskEntity,
              filterOptions: [{ token: TaskEntity.token(a => a.domain), value: domain }]
              }} create onCreate={() => createTask(ctx.value, domain!)} />
            </AutoFocus>
        </div>
        <div className="col-sm-4">
          <EntityLine ctx={ctx.subCtx(w => w.ifUserGroup)}
            onChange={forceUpdate}
            helpText={<MatchMessage result={p.matchResult?.match.userGroup} />}
            findOptions={{
              queryName: BillableUserGroupEntity,
              filterOptions: [
                {
                  token: BillableUserGroupEntity.token(a => a.entity.users).any().expression<IDomainEntity[]>("Domains").any(), value: domain,
                  pinned: { active: "Checkbox_Checked", label: "Only groups with members of " + (getToString(domain) ?? " - "), column: 2 }
                }
              ]
            }} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-8">
          <h4>{BillingRuleMessage.Result.niceToString()}</h4>
        </div>
        <div className="col-sm-4">
          <h4>{BillingRuleMessage.Candidates.niceToString()}</h4>
        </div>
      </div>

      <div>
        <div className="row">
          <div className="col-sm-4">
            <AutoLine ctx={ctx.subCtx(b => b.thenBehaviour)}
              onChange={() => { ctx.value.thenOrderPosition = null; forceUpdate(); }} />
          </div>
          <div className="col-sm-4">
            {ctx.value.thenBehaviour != "NotWorkable" && <EntityLine ctx={ctx.subCtx(b => b.thenOrderPosition)}
              onChange={forceUpdate}
              findOptions={{
                queryName: OrderPositionEntity,
                filterOptions: [
                  {
                    token: OrderPositionEntity.token(a => a.order.entity!.domains).any(),
                    value: domain,
                    pinned: { label: "Only for project " + getToString(domain), active: "Checkbox_Checked" },
                  }
                ],
              }} />}
          </div>
          <div className="col-sm-4">
            <SearchValueLine
              initialValue={0}
              ctx={ctx}
              findOptions={{
                queryName: WorkLogEntity,
                includeDefaultFilters: false,
                filterOptions: [
                  { token: WorkLogEntity.token(a => a.entity.task!.entity!.domain), value: domain },
                  ctx.value.ifUserGroup && { token: WorkLogEntity.token(a => a.entity.user).expression<BillableUserGroupEntity[]>("BillableUserGroups").any(), value: ctx.value.ifUserGroup },
                  ctx.value.ifTask && { token: WorkLogEntity.token(a => a.entity.task).expression<TaskEntity[]>("AncestorTasks").any(), value: ctx.value.ifTask },
                  ...WorkLogLabelsFilterOptions(ctx.value.ifLabels),
                ],
                columnOptionsMode: "Add",
                columnOptions: [
                  { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition) }
                ]
              }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export async function createTask(br: BillingRuleEntity, domain: Lite<IDomainEntity>): Promise<TaskEntity | undefined> {
  if (br.thenOrderPosition == null)
    return Constructor.construct(TaskEntity, {
      domain: domain,
      title: ""
    });

  var op = await Navigator.API.fetch(br.thenOrderPosition);

  var order = await Navigator.API.fetch(op.order);

  return Constructor.construct(TaskEntity, {
    domain: domain,
    title: `${order.navisionOrderNumber} - ${op.role} - ${op.orderReference}`
  });
}
