import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { ColumnOption, FilterOption, FindOptions, SearchControl } from '../../../../Framework/Signum/React/Search';
import { BusinessCaseEntity, CharterEntity, ProjectCharterMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { ProjectAssumptionEntity, ProjectConstraintEntity, ProjectDeliverableEntity, GoalEntity, ProjectRequirementEntity } from '../../PSC/Meros.Planning.PSC';
import { Entity, is, Lite, MList, newMListElement, SearchMessage } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import PSCModal from '../../PSC/Templates/PSCModal';
import Goals from '../../PSC/Templates/Goals';
import './BusinessCase.css'
import { HtmlViewer } from '../../../../Framework/Extensions/Signum.Dashboard/Admin/TextPart';
import ProjectRequirements from '../../PSC/Templates/ProjectRequirements';
import { getQueryKey, PseudoType, Type } from '@framework/Reflection';
import ProjectDeliverables from '../../PSC/Templates/ProjectDeliverables';
import ProjectConstraints from '../../PSC/Templates/ProjectConstraints';
import ProjectAssumptions from '../../PSC/Templates/ProjectAssumptions';
import { ProjectMessage } from '../../../Meros.Project/Meros.Project';

export function ProjectPartGrid(p: { ctx: TypeContext<MList<Lite<Entity>>>, parentEntity: CharterEntity | BusinessCaseEntity , type: Type<Entity>, columns: ColumnOption[] }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  return (
    <div>
      <span>{ctx.niceName()}</span>
      <a className="ms-2" href="#"
        title={ProjectMessage.Select0.niceToString(ctx.niceName())}
        role="button"
        tabIndex={0}
        onClick={async e => {
          e.preventDefault();
          var items = await Finder.findMany({
            queryName: getQueryKey(p.type),
            filterOptions: [
              { token: 'Domain', value: p.parentEntity.domain, frozen: true },
              { token: 'Entity', operation: 'IsNotIn', value: ctx.value.map(pg => pg.element), frozen: true },
            ]
          }, { searchControlProps: { create: false } });
          if (items == null)
            return;

          items.forEach(g => ctx.value.push(newMListElement(g)));
          ctx.binding.setValue(ctx.value);
          p.parentEntity.modified = true;

          forceUpdate();
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon aria-hidden={true} icon="magnifying-glass" />
      </a>
      {(p.type.typeName == ProjectConstraintEntity.typeName || p.type.typeName == ProjectAssumptionEntity.typeName) && <a className="ms-2" href="#"
        title={SearchMessage.CreateNew0_G.niceToString(p.type.niceName())}
        role="button"
        tabIndex={0}
        onClick={async e => {
          e.preventDefault();
          PSCModal.show(p.type.nicePluralName(), ref =>
            p.type.typeName == ProjectConstraintEntity.typeName ? <ProjectConstraints project={p.parentEntity.domain} innerRef={ref} /> :
              <ProjectAssumptions project={p.parentEntity.domain} innerRef={ref} />);
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon aria-hidden={true} icon="external-link-square" />
      </a>}
      <SearchControl
        showHeader={false}
        showFooter={false}
        allowSelection={false}
        findOptions={{
          queryName: getQueryKey(p.type),
          filterOptions: [{ token: 'Entity', operation: 'IsIn', value: ctx.value.map(pg => pg.element), frozen: true }],
          columnOptionsMode: 'ReplaceAll',
          columnOptions: [
            ...p.columns,
            { token: 'Entity.Id', displayName: '' },
          ],
        }}
        formatters={{
          'Entity.Id': removeLinkFormatter(ctx, forceUpdate),
          'Entity.Description': new Finder.CellFormatter((cell, cfc) => <HtmlViewer text={cell} />, true),
        }}
      />
    </div>
  );
}

export function PSCGrid(p: { ctx: TypeContext<MList<Lite<Entity>>>, type: Type<Entity>, parentEntity: CharterEntity | BusinessCaseEntity, extraFilter?: FilterOption, extraColumn?: ColumnOption }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  return (
    <div>
      <span>{ctx.niceName()}</span>
      <a className="ms-2" href="#"
        role="button"
        tabIndex={0}
        title={ProjectMessage.Select0.niceToString(ctx.niceName())}
        onClick={async e => {
          e.preventDefault();
          var selectedItems = await Finder.findMany({
            queryName: getQueryKey(p.type),
            filterOptions: [
              { token: GoalEntity.token(pg => pg.domain), value: p.parentEntity.domain, frozen: true },
              p.ctx.value.length > 0 ? { token: GoalEntity.token(pg => pg.entity), operation: 'IsNotIn', value: ctx.value.map(pg => pg.element), frozen: true } : undefined,
              p.extraFilter,
            ]
          }, { searchControlProps: { create: false } });
          if (selectedItems == null)
            return;

          selectedItems.forEach(g => ctx.value.push(newMListElement(g)));
          p.parentEntity.modified = true;

          forceUpdate();
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon aria-hidden={true} icon="magnifying-glass" />
      </a>
      <a className="ms-2" href="#"
        title={SearchMessage.CreateNew0_G.niceToString(p.type.niceName())}
        role="button"
        tabIndex={0}
        onClick={async e => {
          e.preventDefault();
          PSCModal.show(p.type.nicePluralName(), ref =>
            p.type.typeName == ProjectRequirementEntity.typeName ? <ProjectRequirements project={p.parentEntity.domain} innerRef={ref} /> :
              p.type.typeName == GoalEntity.typeName ? <Goals domain={p.parentEntity.domain} innerRef={ref} /> :
                p.type.typeName == ProjectDeliverableEntity.typeName ? <ProjectDeliverables project={p.parentEntity.domain} innerRef={ref} /> :
                  <div>{p.type.typeName} is not Implemented in PSCGrid!</div>);
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon aria-hidden={true} icon="external-link-square" />
      </a>
      <SearchControl
        showHeader={false}
        showFooter={false}
        allowSelection={false}
        findOptions={{
          queryName: getQueryKey(p.type),
          filterOptions: [{ token: GoalEntity.token(pg => pg.entity), operation: 'IsIn', value: ctx.value.map(pg => pg.element), frozen: true }],
          columnOptionsMode: 'ReplaceAll',
          columnOptions: [
            { token: GoalEntity.token(pg => pg.entity).expression("UniqID"), displayName: 'Id' },
            { token: GoalEntity.token(pg => pg.title) },
            { token: GoalEntity.token(pg => pg.entity.description) },
            p.extraColumn ? p.extraColumn : undefined,
            { token: 'Entity.Id', displayName: '' },
          ].notNull(),
          orderOptions: [{ token: GoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
        }}
        formatters={{
          'Entity.Description': new Finder.CellFormatter((cell, cfc) => <HtmlViewer text={cell} />, true),
          'Entity.Id': removeLinkFormatter(ctx, forceUpdate)
        }}
      />
    </div>
  );
}


function removeLinkFormatter(ctx: TypeContext<MList<Lite<Entity>>>, onRefresh: () => void): Finder.CellFormatter {
  return (new Finder.CellFormatter((cell, cfc) => <a href='#'
    role="button"
    tabIndex={0}
    onClick={e => {
      e.preventDefault();
      var item = ctx.value.single(i => is(cfc.row.entity, i.element));
      ctx.value.remove(item);
      ctx.binding.setValue(ctx.value);
      onRefresh();
    }}>
    <FontAwesomeIcon aria-hidden={true} icon="x" fontSize="12" color="red" />
  </a>, false)
  );
}
