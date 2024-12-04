import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, ReadonlyBinding } from '@framework/Lines'
import { ColumnOption, FilterOption, SearchControl, SearchValueLine } from '../../../../Framework/Signum/React/Search';
import { BusinessCaseEntity, ProjectCharterEntity, ProjectCharterMessage } from '../Meros.Planning.BusinessCase';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import * as Services from '@framework/Services'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import { IProjectScope, ProjectAssumptionEntity, ProjectConstraintEntity, ProjectDeliverableEntity, ProjectGoalEntity, ProjectRequirementEntity, RequirementScope } from '../../PSC/Meros.Planning.PSC';
import { Entity, is, JavascriptMessage, Lite, MList, newMListElement, SearchMessage } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { Tabs, Tab } from 'react-bootstrap';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol';
import { FileImage } from '../../../../Framework/Extensions/Signum.Files/Components/FileImage';
import { StakeholderEntity } from '../../../Meros.Stakeholder/Meros.Stakeholder';
import { EventEntity } from '../../../Meros.Roadmap/Meros.Roadmap';
import { OrderPositionEntity } from '../../../Meros.Project/Orders/Meros.Project.Orders';
import PSCModal from '../../PSC/Templates/PSCModal';
import ProjectGoals from '../../PSC/Templates/ProjectGoals';
import { NavDropdown } from 'react-bootstrap';
import './BusinessCase.css'
import { downloadFile } from '../../../../Framework/Extensions/Signum.Files/Components/FileDownloader';
import { HtmlViewer } from '../../../../Framework/Extensions/Signum.Dashboard/Admin/TextPart';
import ProjectRequirements from '../../PSC/Templates/ProjectRequirements';
import { getQueryKey, Type } from '@framework/Reflection';
import ProjectDeliverable from '../../PSC/Templates/ProjectDeliverable';
import ProjectDeliverables from '../../PSC/Templates/ProjectDeliverables';
import ProjectConstraints from '../../PSC/Templates/ProjectConstraints';
import ProjectAssumptions from '../../PSC/Templates/ProjectAssumptions';
import { PlanningRoleEntity } from '../../Base/Meros.Planning.Base';
import { Constructor } from '../../../../Framework/Signum/React/Constructor';


export function ProjectPartGrid(p: { ctx: TypeContext<MList<Lite<Entity>>>, parentEntity: ProjectCharterEntity | BusinessCaseEntity, type: Type<Entity>, columns: ColumnOption[] }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  return (
    <div>
      <span>{ctx.niceName()}</span>
      <a className="ms-2" href="#"
        title={ProjectCharterMessage.Select0.niceToString(ctx.niceName())}
        onClick={async e => {
          e.preventDefault();
          var items = await Finder.findMany({
            queryName: getQueryKey(p.type),
            filterOptions: [
              { token: 'Project', value: p.parentEntity.project, frozen: true },
              { token: 'Entity', operation: 'IsNotIn', value: ctx.value.map(pg => pg.element), frozen: true },
            ]
          }, { searchControlProps: { create: false } });
          if (items == null)
            return;

          items.forEach(g => ctx.value.push(newMListElement(g)));
          p.parentEntity.modified = true;

          forceUpdate();
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon icon="magnifying-glass" />
      </a>
      {(p.type.typeName == ProjectConstraintEntity.typeName || p.type.typeName == ProjectAssumptionEntity.typeName) && <a className="ms-2" href="#"
        title={SearchMessage.CreateNew0_G.niceToString(p.type.niceName())}
        onClick={async e => {
          e.preventDefault();
          PSCModal.show(p.type.nicePluralName(), ref =>
            p.type.typeName == ProjectConstraintEntity.typeName ? <ProjectConstraints project={p.parentEntity.project} innerRef={ref} /> :
              <ProjectAssumptions project={p.parentEntity.project} innerRef={ref} />);
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon icon="external-link-square" />
      </a>}
      <SearchControl
        showHeader={false}
        showFooter={false}
        allowSelection={false}
        findOptions={{
          queryName: getQueryKey(p.type),
          filterOptions: [{ token: 'Project', operation: 'IsIn', value: ctx.value.map(pg => pg.element), frozen: true }],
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

export function PSCGrid(p: { ctx: TypeContext<MList<Lite<Entity>>>, type: Type<Entity>, parentEntity: ProjectCharterEntity | BusinessCaseEntity, extraFilter?: FilterOption, extraColumn?: ColumnOption }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  return (
    <div>
      <span>{ctx.niceName()}</span>
      <a className="ms-2" href="#"
        title={ProjectCharterMessage.Select0.niceToString(ctx.niceName())}
        onClick={async e => {
          e.preventDefault();
          var selectedItems = await Finder.findMany({
            queryName: getQueryKey(p.type),
            filterOptions: [
              { token: ProjectGoalEntity.token(pg => pg.project), value: p.parentEntity.project, frozen: true },
              p.ctx.value.length > 0 ? { token: ProjectGoalEntity.token(pg => pg.entity), operation: 'IsNotIn', value: ctx.value.map(pg => pg.element), frozen: true } : undefined,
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
        <FontAwesomeIcon icon="magnifying-glass" />
      </a>
      <a className="ms-2" href="#"
        title={SearchMessage.CreateNew0_G.niceToString(p.type.niceName())}
        onClick={async e => {
          e.preventDefault();
          PSCModal.show(ProjectRequirementEntity.nicePluralName(), ref =>
            p.type.typeName == ProjectRequirementEntity.typeName ? <ProjectRequirements project={p.parentEntity.project} innerRef={ref} /> :
              p.type.typeName == ProjectGoalEntity.typeName ? <ProjectGoals project={p.parentEntity.project} innerRef={ref} /> :
                p.type.typeName == ProjectDeliverableEntity.typeName ? <ProjectDeliverables project={p.parentEntity.project} innerRef={ref} /> :
                  <div>{p.type.typeName} is not Implemented in PSCGrid!</div>);
        }}
        style={{ color: "gray" }}>
        <FontAwesomeIcon icon="external-link-square" />
      </a>
      <SearchControl
        showHeader={false}
        showFooter={false}
        allowSelection={false}
        findOptions={{
          queryName: getQueryKey(p.type),
          filterOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity), operation: 'IsIn', value: ctx.value.map(pg => pg.element), frozen: true }],
          columnOptionsMode: 'ReplaceAll',
          columnOptions: [
            { token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), displayName: 'Id' },
            { token: ProjectGoalEntity.token(pg => pg.title) },
            { token: ProjectGoalEntity.token(pg => pg.entity.description) },
            p.extraColumn ? p.extraColumn : undefined,
            { token: 'Entity.Id', displayName: '' },
          ].notNull(),
          orderOptions: [{ token: ProjectGoalEntity.token(pg => pg.entity).expression("UniqID"), orderType: 'Ascending' }]
        }}
        formatters={{
          'Entity.Description': new Finder.CellFormatter((cell, cfc) => <HtmlViewer text={cell} />, true),
          'Entity.Id': removeLinkFormatter(ctx, forceUpdate)
        }}
      />
    </div>
  );
}

function removeLinkFormatter(ctx: TypeContext<MList<Lite<Entity>>>, onRefresh: () => void) {
  return (new Finder.CellFormatter((cell, cfc) => <a className='' href='#' onClick={e => {
    e.preventDefault();
    var item = ctx.value.single(i => is(cfc.row.entity, i.element));
    ctx.value.remove(item);
    ctx.findParentCtx(ProjectCharterEntity.typeName).value.modified = true;
    onRefresh();
  }} ><FontAwesomeIcon icon="x" fontSize="12" color="red" /></a>, false)
  );
}
