import { RouteObject } from 'react-router'
import { PlannedCapacityEntity, PlannedCapacityLiteModel, PlanningRolePlannedCapacityMixin } from './Meros.PortfolioExt.PlannedCapacity';
import { EntitySettings, Navigator } from '@framework/Navigator';
import { Constructor } from '@framework/Constructor';
import { Entity, Lite, getMixin, getToString } from '@framework/Signum.Entities';
import { PortfolioEntity, ProgramEntity, ProjectEntity, ProjectPortfolioMixin } from '../../Meros.Project/Meros.Project';
import { Finder } from '@framework/Finder';
import { PlanningRoleEntity } from '../../Meros.PlanningProject/Base/Meros.PlanningProject.Base';
import { EntityLine, TypeContext } from '@framework/Lines';

export namespace PlannedCapacityClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(PlannedCapacityEntity, a => import('./PlannedCapacity')));

    Navigator.getSettings(PlanningRoleEntity)!.overrideView(rep => {
      rep.insertAfterLine(p => p.project, l => [<PlanningRoleCapacity ctx={rep.ctx} />]);
    });


    Constructor.registerConstructor(PlannedCapacityEntity, async props => {

      var domain = props?.domain;
      var parent: Lite<Entity> | null = null;

      if (domain == null)
        return undefined;

      if (PortfolioEntity.isLite(domain)) {
        parent = await Finder.inDB(domain, PortfolioEntity.token(p => p.entity.parentPortfolio));
        if (parent == null)
          return PlannedCapacityEntity.New({ domain: domain });
      } else if (ProgramEntity.isLite(domain)) {
        parent = await Finder.inDB(domain, ProgramEntity.token(p => p.entity.portfolio));
      }
      else if (ProjectEntity.isLite(domain)) {
        parent = await Finder.inDB(domain, ProjectEntity.token(p => p.entity).mixin(ProjectPortfolioMixin).append(a => a.parentDomain));
      }
      else
        throw `Unsupported source type ${typeof domain}`;

      var parentCapacity = await Finder.find<PlannedCapacityEntity>({
        queryName: PlannedCapacityEntity,
        filterOptions: [{ token: PlannedCapacityEntity.token(pc => pc.domain), value: parent }]
      }, { searchControlProps: { create: false } });

      if (!parentCapacity)
        return undefined;
      var entity = await Navigator.API.fetch(parentCapacity);

      return PlannedCapacityEntity.New({
        domain: domain,
        parent: parentCapacity,
        role: entity.role,
        startDate: entity.startDate,
        endDate: entity.endDate
      });
    });
  }
}

function PlanningRoleCapacity(p: { ctx: TypeContext<PlanningRoleEntity> }) {
  var mixin = getMixin(p.ctx.value, PlanningRolePlannedCapacityMixin);
  return <EntityLine ctx={p.ctx.subCtx(PlanningRolePlannedCapacityMixin).subCtx(s => s.capacity, { labelColumns: 4 })}
    findOptions={{
      queryName: PlannedCapacityEntity,
      filterOptions: [
        { token: PlannedCapacityEntity.token(c => c.domain), value: p.ctx.value.project, frozen: true }
      ]
    }} onChange={e => {
      if (mixin.capacity) {
        p.ctx.value.name = getToString((mixin.capacity.model as PlannedCapacityLiteModel).role);
        p.ctx.frame?.frameComponent.forceUpdate();
      }
    }}
  />;
}

