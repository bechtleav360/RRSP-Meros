import * as React from 'react';
import { JavascriptMessage, Lite, getToString, is } from '@framework/Signum.Entities';
import { ProjectWorkPackageEntity, WorkPackageConfigurationEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage';
import { DateTime } from 'luxon';
import { useAPI, useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { PlanningRoleEntity } from '../../Base/Meros.Planning.Base';
import { toNumberFormat } from '@framework/Reflection';
import { AggregateFunction } from '../../../../Framework/Signum/React/Signum.DynamicQuery.Tokens';
import { classes, softCast } from '../../../../Framework/Signum/React/Globals';
import { ProjectServiceEntity } from '../../PSC/Meros.Planning.PSC';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';

export function WorkPackagesSummary(p: { projectId: string, workPackages: ProjectWorkPackageEntity[]; configuration: WorkPackageConfigurationEntity | null | undefined; }): React.JSX.Element {
  const forceUpdate = useForceUpdate();

  var roles = useAPI(() => Finder.fetchEntities({
    queryName: PlanningRoleEntity,
    filterOptions: [{ token: PlanningRoleEntity.token(pr => pr.project.id), value: p.projectId }]
  }).then(list => list.toMap(l => l.id!)), [p.projectId], { avoidReset: true });

  var services = useAPI(() => Finder.fetchEntities({
    queryName: ProjectServiceEntity,
    filterOptions: [
      { token: ProjectServiceEntity.token(s => s.project.id), value: p.projectId },
      { token: ProjectServiceEntity.token(s => s.entity.parent), value: null},
    ],
  }), [p.projectId], { avoidReset: true });

  if (roles === undefined || services === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;


  if (p.workPackages.filter(wp => !wp.isNew).some(wp => !wp.startDate || !wp.endDate))
    return <div className='alert alert-warning'>{WorkPackageMessage.PlanningDataIsNotCompletedFirstSavePlanningInTheWorkPackageDiagram.niceToString()}</div>;

  var startDate = p.workPackages.min(wp => wp.startDate)!;
  var endDate = p.workPackages.max(wp => wp.endDate)!;
  var duration = Math.ceil(DateTime.fromISO(endDate).diff(DateTime.fromISO(startDate), 'weeks').weeks);
  if (p.configuration?.planTolerance) {
    endDate = DateTime.fromISO(endDate).plus({ 'weeks': p.configuration.planTolerance * duration }).endOf('week').toISODate()!;
    duration = Math.ceil(DateTime.fromISO(endDate).diff(DateTime.fromISO(startDate), 'weeks').weeks);
  }
  var leaves = p.workPackages.filter(wp => !wp.isNew && !p.workPackages.some(l => is(l.parent, wp)));
  var sumOfPlannedEffort = leaves.sum(wp => wp.plannedEffort ?? 5);
  var percentFormat = toNumberFormat("P0");
  var decimalFormat = toNumberFormat("0");

  var sumOfServicesEstimation = services.sum(s => s.estimation ?? 0);

  return (<div>
    <div className="row">
      <div className="col-sm-12">
        <h5 className='mt-2'>{WorkPackageMessage.ProjectSummary.niceToString()}</h5>
        <table className="table table-bordered my-2">
          <tbody>
            <tr>
              <th className="table-primary" style={{ width: '20%' }}>{ProjectWorkPackageEntity.nicePropertyName(wp => wp.startDate)}</th>
              <td className="" style={{ width: '20%' }}><strong>{ISO2Local(startDate)}</strong></td>
              <th className="table-primary" style={{ width: '20%' }}>{`${ProjectWorkPackageEntity.nicePropertyName(wp => wp.minimumEffort)} (${WorkPackageMessage.PD.niceToString()})`}</th>
              <td className="" style={{ width: '40%' }}><strong>{leaves.sum(wp => wp.minimumEffort ?? 5)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary">{ProjectWorkPackageEntity.nicePropertyName(wp => wp.endDate)}</th>
              <td className=""><strong>{ISO2Local(leaves.max(wp => wp.endDate)!)}</strong></td>
              <th className="table-primary">{`${ProjectWorkPackageEntity.nicePropertyName(wp => wp.riskDrivenEffort)} (${WorkPackageMessage.PD.niceToString()})`}</th>
              <td className=""><strong>{leaves.sum(wp => wp.riskDrivenEffort ?? 5)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary">{WorkPackageMessage.EndDateWithBuffer0.niceToString().formatHtml(<small>{percentFormat.format(p.configuration?.planTolerance ?? 0)}</small>)}</th>
              <td className=""><strong>{ISO2Local(endDate)}</strong></td>
              <th className="table-primary">{`${ProjectWorkPackageEntity.nicePropertyName(wp => wp.plannedEffort)} (${WorkPackageMessage.PD.niceToString()})`}</th>
              <td className=""><strong>{leaves.sum(wp => wp.plannedEffort ?? 5)}</strong></td>
            </tr>
            <tr>
              <th className="table-primary">{WorkPackageMessage.Duration.niceToString()}</th>
              <td className=""><strong>{decimalFormat.format(duration)}</strong></td>
              <th className="table-primary">{`${ProjectServiceEntity.nicePluralName()} (${WorkPackageMessage.PD.niceToString()})`}</th>
              <td className=""><strong>{sumOfServicesEstimation}</strong></td>
            </tr>
            <tr>
              <th className="table-primary">{WorkPackageMessage.NumberOfIterations.niceToString()}</th>
              <td className=""><strong>{Math.ceil(duration / (p.configuration?.weeksPerSprint ?? 3))}</strong></td>
              <td></td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div className="row">
      <div className="col-sm-12">
        <h5 className='mt-2'>{ProjectWorkPackageEntity.nicePluralName()}</h5>
        <table className="table table-bordered table-striped my-2">
          <thead className="table-primary text-center align-middle">
            <tr>
              <th className="" rowSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.RoleName.niceToString()}</th>
              <th className="" colSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.RequiredCapacity.niceToString()}</th>
              <th className="" rowSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.AssignedCapacityPD.niceToString()}</th>
              <th className="" rowSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.AllocatedCapacityPD.niceToString()}</th>
              <th className="" colSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.NumberOfWorkPackages.niceToString()}</th>
            </tr>
            <tr>
              <th className="" style={{ width: '10%' }}>{WorkPackageMessage.PD.niceToString()}</th>
              <th className="" style={{ width: '10%' }}>{WorkPackageMessage.Percent.niceToString()}</th>
              <th className="" style={{ width: '10%' }}>{AggregateFunction.niceToString('Count')}</th>
              <th className="" style={{ width: '10%' }}>{WorkPackageMessage.Percent.niceToString()}</th>
            </tr>
          </thead>
          <tbody>
            {leaves.orderBy(wp => wp.assignedTo).groupBy(wp => wp.assignedTo ? getToString(wp.assignedTo) : "Null").map(gr => {
              var assignedCapacity = gr.elements.sum(wp => wp.plannedEffort ?? 5);
              var textClass = gr.key == "Null" ? 'text-danger' : '';
              var role = gr.key == "Null" ? null : roles!.get(gr.elements.first().assignedTo!.id!);
              var allocatedPercent = role ? role.allocated / role.capacityPerWeek : 0;
              var allocatedColor = allocatedPercent < 0.8 ? 'text-danger' : allocatedPercent < 0.95 ? 'text-warning' : 'text-success';
              return <tr key={gr.key}>
                <td className={classes(textClass)}><strong>{gr.key == "Null" ? WorkPackageMessage.NotAssignedToAnyRole.niceToString() : gr.key}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{assignedCapacity}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{percentFormat.format(assignedCapacity / sumOfPlannedEffort)}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{role && decimalFormat.format(role.capacityPerWeek * duration)}</strong></td>
                <td className={classes(textClass, "text-end", allocatedColor)}><strong>{role && decimalFormat.format(role.allocated * duration)}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{gr.elements.length}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{percentFormat.format(gr.elements.length / leaves.length)}</strong></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </div>

    {services.length > 0 && <div className="row">
      <div className="col-sm-12">
        <h5 className='mt-2'>{ProjectServiceEntity.nicePluralName()}</h5>
        <table className="table table-bordered table-striped my-2">
          <thead className="table-primary text-center align-middle">
            <tr>
              <th className="" rowSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.RoleName.niceToString()}</th>
              <th className="" colSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.RequiredCapacity.niceToString()}</th>
              <th className="" rowSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.AssignedCapacityPD.niceToString()}</th>
              <th className="" rowSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.AllocatedCapacityPD.niceToString()}</th>
              <th className="" colSpan={2} style={{ width: '20%' }}>{WorkPackageMessage.NumberOfServices.niceToString()}</th>
            </tr>
            <tr>
              <th className="" style={{ width: '10%' }}>{WorkPackageMessage.PD.niceToString()}</th>
              <th className="" style={{ width: '10%' }}>{WorkPackageMessage.Percent.niceToString()}</th>
              <th className="" style={{ width: '10%' }}>{AggregateFunction.niceToString('Count')}</th>
              <th className="" style={{ width: '10%' }}>{WorkPackageMessage.Percent.niceToString()}</th>
            </tr>
          </thead>
          <tbody>
            {services.orderBy(s => s.assignedTo).groupBy(s => s.assignedTo ? getToString(s.assignedTo) : "Null").map(gr => {
              var assignedCapacity = gr.elements.sum(s => s.estimation ?? 0);
              var textClass = gr.key == "Null" ? 'text-danger' : '';
              var role = gr.key == "Null" ? null : roles!.get(gr.elements.first().assignedTo!.id!);
              var allocatedPercent = role ? role.allocated / role.capacityPerWeek : 0;
              var allocatedColor = allocatedPercent < 0.8 ? 'text-danger' : allocatedPercent < 0.95 ? 'text-warning' : 'text-success';
              return <tr key={gr.key}>
                <td className={classes(textClass)}><strong>{gr.key == "Null" ? WorkPackageMessage.NotAssignedToAnyRole.niceToString() : gr.key}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{assignedCapacity}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{percentFormat.format(assignedCapacity / sumOfServicesEstimation)}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{role && decimalFormat.format(role.capacityPerWeek * duration)}</strong></td>
                <td className={classes(textClass, "text-end", allocatedColor)}><strong>{role && decimalFormat.format(role.allocated * duration)}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{gr.elements.length}</strong></td>
                <td className={classes(textClass, "text-end")}><strong>{percentFormat.format(gr.elements.length / services?.length!)}</strong></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </div>}
  </div>);
}

export function ISO2Local(date: string): string {
  return DateTime.fromISO(date).toLocaleString();
}
