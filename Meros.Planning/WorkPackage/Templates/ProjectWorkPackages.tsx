import * as React from 'react'
import { AutoLine, EntityLine, TextAreaLine, EntityStrip } from '@framework/Lines'
import { useAPI, useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite, is } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ProjectDeliverableEntity, ProjectRequirementEntity } from '../../PSC/Meros.Planning.PSC'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { renderBorderedHtml, renderBorderedText, renderFocusableItem, renderControlWithHelp } from '../../PSC/PSCClient'
import { PlanningRoleEntity } from '../../Base/Meros.Planning.Base'
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, WorkPackageConfigurationEntity, WorkPackageMessage } from '../Meros.Planning.WorkPackage'
import { ProjectRiskEntity } from '../../../Meros.Risk/Meros.Risk'
import { DateTime } from 'luxon'
import { DropdownList } from 'react-widgets'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { WorkPackagesSummary } from './WorkPackagesSummary'
import PSCEditor from '../../PSC/Templates/PSCEditor'

interface SprintInfo {
  id: number | null;
  name: string;
}

export default function ProjectWorkPackages(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ProjectWorkPackageEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectWorkPackageEntity[]) => Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [
      { token: ProjectWorkPackageEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.title = oldItem.title;
        newItem.parent = oldItem.parent;
        newItem.description = oldItem.description;
        newItem.purpose = oldItem.purpose;
        newItem.requirements = [...oldItem.requirements];
        newItem.minimumEffort = oldItem.minimumEffort;
        newItem.riskDrivenEffort = oldItem.riskDrivenEffort;
        newItem.plannedEffort = oldItem.plannedEffort;
        newItem.assignedTo = oldItem.assignedTo;
        newItem.deliverables = [...oldItem.deliverables];
        newItem.prerequisites = [...oldItem.prerequisites];
        newItem.risks = [...oldItem.risks];
        newItem.type = oldItem.type;
        newItem.sprintNumber = oldItem.sprintNumber;
        newItem.weekNumber = oldItem.weekNumber;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewWorkPackage = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newWorkPackage = prevNewWorkPackage && prevNewWorkPackage.saving != 'saved' ? prevNewWorkPackage : ProjectWorkPackageEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newWorkPackage);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  var configuration = useAPI(() => Finder.fetchEntities({
    queryName: WorkPackageConfigurationEntity,
    filterOptions: [
      { token: WorkPackageConfigurationEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => list.singleOrNull()), [p.project]);

  var sprints = React.useMemo(() => {
    if (configuration == null)
      return [];
    var start = configuration?.startDate ? DateTime.fromISO(configuration.startDate).startOf('week') : DateTime.now().startOf('week');
    var end = DateTime.now().endOf('year');
    var list: SprintInfo[] = [{ id: null, name: " - " }];
    var sn = 1;
    while (start < end) {
      var sprintEnd = start.plus({ week: configuration?.weeksPerSprint }).minus({ day: -1 });
      list.push({ id: sn, name: WorkPackageMessage.Sprint0From1To2.niceToString(sn, start.toLocaleString(), sprintEnd.toLocaleString()) });
      start = sprintEnd.plus({ day: 1 });
      sn++;
    };
    return list;
  }, [configuration]);

  if (nodes === undefined || configuration === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ProjectWorkPackageEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectWorkPackageOperation.Save.key}
      deleteOperationKey={ProjectWorkPackageOperation.Delete.key}
      moveOperationKey={ProjectWorkPackageOperation.Move.key}
      extraButtons={[
        <button className="btn btn-sm btn-outline-primary" onClick={e => {
          e.preventDefault();
          MessageModal.show({
            title: WorkPackageMessage.Summary.niceToString(),
            message: <WorkPackagesSummary projectId={p.project.id?.toString()!} workPackages={nodes} configuration={configuration} />,
            size: 'lg',
            style: 'info',
            buttons: 'ok'
          })
        }}>{WorkPackageMessage.Summary.niceToString()}</button>
      ]}
      hasWriteAccess={hasWriteAccess}
      isTree={true}
      extraColumns={p => {
        var ctx = p.ctx;
        var node = p.node;
        const hasChild = nodes.some(n => is(n.parent, node));
        return (
          <>
            <td style={{ width: '24%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={p.forceUpdate} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == p.clickedItem) : renderBorderedText(ctx.subCtx(g => g.title), p.setClickedItem, undefined, { minHeight: 52 })}
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.sprintNumber), <DropdownList
                data={sprints}
                dataKey={'id'}
                textField='name'
                defaultValue={node.sprintNumber ? sprints?.single(sp => sp.id == node.sprintNumber).name : undefined}
                onChange={value => {
                  if (typeof value != 'string') {
                    node.sprintNumber = value.id;
                    node.modified = true;
                    p.forceUpdate();
                  }
                }} />, p.connections, p.typeHelp), ctx.subCtx(g => g.sprintNumber).niceName() == p.clickedItem) : renderBorderedText(ctx.subCtx(g => g.sprintNumber), p.setClickedItem, node.sprintNumber ? sprints?.single(sp => sp.id == node.sprintNumber).name : undefined, { paddingLeft: 5 })}
            </td>
            <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {renderControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)} onChange={p.forceUpdate}
                itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
                findOptions={{
                  queryName: ProjectWorkPackageEntity,
                  orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectWorkPackageEntity.token(g => g.project), value: node.project, frozen: true },
                    { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                    { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.type), <AutoLine ctx={ctx.subCtx(g => g.type)} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.assignedTo), <EntityLine ctx={ctx.subCtx(g => g.assignedTo)} onChange={p.forceUpdate}
                readOnly={hasChild ? true : undefined}
                itemHtmlAttributes={{ style: { maxWidth: 130, whiteSpace: 'nowrap', overflow: 'clip' } }}
                findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(g => g.project), value: node.project, frozen: true }] }}
              />, p.connections, p.typeHelp)}
            </td>
            <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.description).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.description), p.setClickedItem, { minHeight: 52 })}
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.purpose), <HtmlEditorLine ctx={ctx.subCtx(g => g.purpose)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.purpose).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.purpose).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.purpose), p.setClickedItem, { minHeight: 52 })}
            </td>
            <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {renderControlWithHelp(node, ctx.subCtx(g => g.requirements), <EntityStrip ctx={ctx.subCtx(g => g.requirements)} onChange={p.forceUpdate}
                onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectRequirementEntity,
                  orderOptions: [{ token: ProjectRequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectRequirementEntity.token(g => g.project), value: node.project, frozen: true },
                    { token: ProjectRequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.startDate), <AutoLine ctx={ctx.subCtx(g => g.startDate)} readOnly />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.endDate), <AutoLine ctx={ctx.subCtx(g => g.endDate)} readOnly />, p.connections, p.typeHelp)}
            </td>
            <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {renderControlWithHelp(node, ctx.subCtx(g => g.minimumEffort), <AutoLine ctx={ctx.subCtx(g => g.minimumEffort)} onChange={p.forceUpdate} readOnly={hasChild ? true : undefined} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.riskDrivenEffort), <AutoLine ctx={ctx.subCtx(g => g.riskDrivenEffort)} onChange={p.forceUpdate} readOnly={hasChild ? true : undefined} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.plannedEffort), <AutoLine ctx={ctx.subCtx(g => g.plannedEffort)} readOnly />, p.connections, p.typeHelp)}
            </td>
            <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {renderControlWithHelp(node, ctx.subCtx(g => g.deliverables), <EntityStrip ctx={ctx.subCtx(g => g.deliverables)} onChange={p.forceUpdate}
                onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectDeliverableEntity,
                  orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectDeliverableEntity.token(g => g.project), value: node.project, frozen: true },
                    { token: ProjectDeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.risks), <EntityStrip ctx={ctx.subCtx(g => g.risks)} onChange={p.forceUpdate}
                onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectRiskEntity,
                  filterOptions: [
                    { token: ProjectRiskEntity.token(g => g.project), value: node.project, frozen: true },
                  ]
                }} />, p.connections, p.typeHelp)}
            </td>
            <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {!configuration?.hideWeekNumber && renderControlWithHelp(node, ctx.subCtx(g => g.weekNumber), <AutoLine ctx={ctx.subCtx(g => g.weekNumber)} onChange={e => {

                if (node.weekNumber && configuration?.weeksPerSprint && node.weekNumber > configuration.weeksPerSprint)
                  node.weekNumber = configuration.weeksPerSprint;

                p.forceUpdate();
              }}

              />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.prerequisites), <EntityStrip ctx={ctx.subCtx(g => g.prerequisites)} onChange={p.forceUpdate}
                onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 160, whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectWorkPackageEntity,
                  orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectWorkPackageEntity.token(g => g.project), value: node.project, frozen: true },
                    { token: ProjectWorkPackageEntity.token(g => g.entity).expression("Children").notAny(), value: node, frozen: true },
                    { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                    { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }} />, p.connections, p.typeHelp)}
            </td>
          </>
        );
      }}
    />
  );
}

