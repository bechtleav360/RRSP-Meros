import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip, EntityTable, EntityLine } from '@framework/Lines'
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { ProjectEntity, ProjectMemberEntity } from '../../../Meros.Project/Meros.Project';
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { PlanningRoleEntity, PlanningRoleMessage, UserWeeklyPlanModel } from '../Meros.Planning.Base';
import { useAPI, useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { DefaultWeeklyProjectPlanEntity } from '../../Meros.Planning';
import { UserContractEntity, UserWorkLogMixin } from '../../../Meros.WorkLogs/Meros.WorkLogs';
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { JavascriptMessage, Lite, getToString, is, liteKey } from '@framework/Signum.Entities';
import { softCast } from '../../../../Framework/Signum/React/Globals';
import { toNumberFormat } from '@framework/Reflection';
import { PlannedCapacityEntity, PlannedCapacityLiteModel } from '../../../Meros.Portfolio/Meros.Portfolio';

export default function PlanningRole(p: { ctx: TypeContext<PlanningRoleEntity> }): React.JSX.Element | string {

  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();
  const [refreshCount, setRefreshCount] = React.useState(1);

  var initialRequest = Finder.useInDB(ctx.value.project, ProjectEntity.token(p => p.entity).expression("ProjectInitiationRequest"), [ctx.value.project]);

  var weeklyPlans = useAPI(() => getDefaultPlans(ctx.value.project, ctx.value.users.map(m => m.element.user))
    .then(list => list.toMap(l => l.user.id!)), [refreshCount, ctx.frame?.refreshCount], { avoidReset: true });

  if (weeklyPlans === undefined || initialRequest === undefined)
    return JavascriptMessage.loading.niceToString();

  function updateAllocated() {
    var role = ctx.value;
    role.allocated = role.users.sum(m => m.element.allocatedCapacity);
    role.unallocated = role.capacityPerWeek - role.allocated;
    forceUpdate();
  }

  var decimalFormat = toNumberFormat("0.0");

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
          {initialRequest && <EntityLine ctx={ctx.subCtx(s => s.capacity)}
            findOptions={{
              queryName: PlannedCapacityEntity,
              filterOptions: [{ token: PlannedCapacityEntity.token(c => c.source), value: initialRequest, frozen: true }]
            }} onChange={e => {
              if (ctx.value.capacity) {
                ctx.value.name = getToString((ctx.value.capacity.model as PlannedCapacityLiteModel).role);
                forceUpdate();
              }
            }}
          />}
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.capacityPerWeek)} onChange={s => updateAllocated()}
            helpText={<span>{PlanningRoleMessage.RequiresAtLeast0Persons.niceToString(Math.ceil(ctx.value.capacityPerWeek / 5))}</span>} />
          <AutoLine ctx={ctx.subCtx(s => s.allocated)} readOnly />

          <AutoLine ctx={ctx.subCtx(s => s.unallocated)} readOnly />
        </div>
        <EntityTable ctx={ctx.subCtx(r => r.users)}
          columns={[
            {
              property: a => a.user,
              template: ectx => <EntityLine ctx={ectx.subCtx(m => m.user)} findOptions={{
                queryName: UserEntity,
                filterOptions: [
                  { token: UserEntity.token(u => u.entity).expression("Projects").any(), value: ctx.value.project, frozen: true },
                  { token: UserEntity.token(u => u.entity), operation: 'IsNotIn', value: ctx.value.users.map(m => m.element.user).notNull(), frozen: true },
                ]
              }} onChange={() => setRefreshCount(a => a + 1)}
                helpText={ectx.value.user && <div className="row">
                  <div className="col-sm-3">{`${UserWeeklyPlanModel.nicePropertyName(u => u.avialable)}: ${decimalFormat.format(weeklyPlans?.get(ectx.value.user.id!)?.avialable ?? 0)}`}</div>
                  <div className="col-sm-3">{`${UserWeeklyPlanModel.nicePropertyName(u => u.thisProject)}: ${decimalFormat.format(weeklyPlans?.get(ectx.value.user.id!)?.thisProject ?? 0)}`}</div>
                  <div className="col-sm-3">{`${UserWeeklyPlanModel.nicePropertyName(u => u.otherProjects)}: ${decimalFormat.format(weeklyPlans?.get(ectx.value.user.id!)?.otherProjects ?? 0)}`}</div>
                  <div className="col-sm-3">{`${UserWeeklyPlanModel.nicePropertyName(u => u.remained)}: ${decimalFormat.format(weeklyPlans?.get(ectx.value.user.id!)?.remained ?? 0)}`}</div>
                </div>
                }
              />,
              headerHtmlAttributes: { style: { width: "80%" } }
            },
            {
              property: a => a.allocatedCapacity,
              template: ectx => <AutoLine ctx={ectx.subCtx(m => m.allocatedCapacity)} onChange={e => updateAllocated()} />
            }
          ]}
        />
      </div>
    </div>
  );
}

async function getDefaultPlans(project: Lite<ProjectEntity>, users: Lite<UserEntity>[]): Promise<UserWeeklyPlanModel[]> {
  var defaultPlans = await Finder.fetchEntities({
    queryName: DefaultWeeklyProjectPlanEntity,
    filterOptions: [
      {
        token: DefaultWeeklyProjectPlanEntity.token(a => a.user),
        operation: 'IsIn',
        value: users
      },
    ]
  });

  var rows = Finder.getResultTable({
    queryName: UserEntity,
    filterOptions: [
      {
        token: UserEntity.token(a => a.entity),
        operation: 'IsIn',
        value: [...users]
      },
    ],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: UserEntity.token(a => a.entity).mixin(UserWorkLogMixin).append(u => u.contract?.entity?.averageWorkDay) },
    ],
  });
  var contracts = (await rows).rows.toObject(r => liteKey(r.entity!), r => r.columns[0] as number);

  return Promise.resolve(users.map(u => {
    var totalPD = (contracts?.[liteKey(u)] ?? 8) * 5 / 8;
    return UserWeeklyPlanModel.New({
      user: u,
      avialable: totalPD,
      thisProject: defaultPlans.filter(dp => is(dp.user, u) && is(dp.project, project)).sum(dp => dp.time) / 8,
      otherProjects: defaultPlans.filter(dp => is(dp.user, u) && !is(dp.project, project)).sum(dp => dp.time) / 8,
      remained: totalPD - (defaultPlans.filter(dp => is(dp.user, u)).sum(dp => dp.time) / 8)
    });
  }));
}
