import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { ColumnOption, FilterOption, FindOptions, SearchControl } from '@framework/Search';
import { BusinessCaseEntity, CharterEntity, ProjectCharterMessage } from '../Meros.PlanningProject.BusinessCase';
import { Finder } from '@framework/Finder';
import { useForceUpdate } from '@framework/Hooks';
import { AssumptionEntity, ConstraintEntity, DeliverableEntity, GoalEntity, RequirementEntity } from '../../PSC/Meros.PlanningProject.PSC';
import { Entity, is, Lite, MList, newMListElement, SearchMessage } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import PSCModal from '../../PSC/Templates/PSCModal';
import GoalsPSC from '../../PSC/Templates/GoalsPSC';
import './BusinessCase.css'
import { HtmlViewer } from '../../../../Framework/Extensions/Signum.Dashboard/Admin/TextPart';
import RequirementsPSC from '../../PSC/Templates/RequirementsPSC';
import { getQueryKey, PseudoType, QueryTokenString, Type } from '@framework/Reflection';
import DeliverablesPSC from '../../PSC/Templates/DeliverablesPSC';
import Constraints from '../../PSC/Templates/ConstrainsPSC';
import Assumptions from '../../PSC/Templates/AssumptionsPSC';
import { IDomainEntity, ProjectMessage } from '../../../Meros.Project/Meros.Project';
import { LinkButton } from '@framework/Basics/LinkButton';

export function ProjectPartGrid(p: { ctx: TypeContext<MList<Lite<Entity>>>, parentEntity: CharterEntity | BusinessCaseEntity, type: Type<Entity>, columns: ColumnOption[], tokenEntity: QueryTokenString<Lite<IDomainEntity>> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  console.log(ctx);
  return (
    <div>
      <span>{ctx.niceName()}</span>
      <LinkButton className="ms-2"
        title={ProjectMessage.Select0.niceToString(ctx.niceName())}
        tabIndex={0}
        onClick={async e => {
          var items = await Finder.findMany({
            queryName: getQueryKey(p.type),
            filterOptions: [
              { token: p.tokenEntity, value: p.parentEntity.domain, frozen: true },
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
      </LinkButton>
      {(p.type.typeName == ConstraintEntity.typeName || p.type.typeName == AssumptionEntity.typeName) && <LinkButton className="ms-2"
        title={SearchMessage.CreateNew0_G.niceToString().forGenderAndNumber(p.type.tryTypeInfo()?.gender).formatWith(p.type.niceName())}
        tabIndex={0}
        onClick={async e => {
          PSCModal.show(p.type.nicePluralName(), ref =>
            p.type.typeName == ConstraintEntity.typeName ? <Constraints domain={p.parentEntity.domain} innerRef={ref} /> :
              <Assumptions domain={p.parentEntity.domain} innerRef={ref} />);
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon aria-hidden={true} icon="external-link-square" />
      </LinkButton>}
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
      <LinkButton className="ms-2"
        tabIndex={0}
        title={ProjectMessage.Select0.niceToString(ctx.niceName())}
        onClick={async e => {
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
      </LinkButton>
      <LinkButton className="ms-2"
        title={SearchMessage.CreateNew0_G.niceToString().forGenderAndNumber(p.type.tryTypeInfo()?.gender).formatWith(p.type.niceName())}
        tabIndex={0}
        onClick={async e => {
          PSCModal.show(p.type.nicePluralName(), ref =>
            p.type.typeName == RequirementEntity.typeName ? <RequirementsPSC domain={p.parentEntity.domain} innerRef={ref} /> :
              p.type.typeName == GoalEntity.typeName ? <GoalsPSC domain={p.parentEntity.domain} innerRef={ref} /> :
                p.type.typeName == DeliverableEntity.typeName ? <DeliverablesPSC domain={p.parentEntity.domain} innerRef={ref} /> :
                  <div>{p.type.typeName} is not Implemented in PSCGrid!</div>);
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon aria-hidden={true} icon="external-link-square" />
      </LinkButton>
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
  return (new Finder.CellFormatter((cell, cfc) => <LinkButton title={undefined}
    onClick={e => {
      e.preventDefault();
      var item = ctx.value.single(i => is(cfc.row.entity, i.element));
      ctx.value.remove(item);
      ctx.binding.setValue(ctx.value);
      onRefresh();
    }}>
    <FontAwesomeIcon aria-hidden={true} icon="x" fontSize="12" color="red" />
  </LinkButton>, false)
  );
}
