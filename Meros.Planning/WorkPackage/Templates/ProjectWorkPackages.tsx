import * as React from 'react'
import { AutoLine, EntityLine, TextAreaLine, EntityStrip, FormGroup } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ProjectDeliverableEntity, ProjectRequirementEntity, PSCMessage } from '../../PSC/Meros.Planning.PSC'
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
import PSCEditor, { applyOldData, NodeInfo } from '../../PSC/Templates/PSCEditor'
import { Operations } from '../../../../Framework/Signum/React/Operations'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FileLine, MultiFileLine } from '../../../../Framework/Extensions/Signum.Files/Files'
import { WorkPackageClient } from '../WorkPackageClient'
import { classes, softCast } from '../../../../Framework/Signum/React/Globals'

interface SprintInfo {
  id: number | null;
  name: string;
}

export default function ProjectWorkPackages(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var hasWriteAccess = React.useMemo(() => ProjectWorkPackageEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<ProjectWorkPackageEntity>[]) => Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [
      { token: ProjectWorkPackageEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<ProjectWorkPackageEntity>>({ node: n }));
    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.description = oldItem.node.description;
        newItem.purpose = oldItem.node.purpose;
        newItem.requirements = [...oldItem.node.requirements];
        newItem.minimumEffort = oldItem.node.minimumEffort;
        newItem.riskDrivenEffort = oldItem.node.riskDrivenEffort;
        newItem.plannedEffort = oldItem.node.plannedEffort;
        newItem.assignedTo = oldItem.node.assignedTo;
        newItem.deliverables = [...oldItem.node.deliverables];
        newItem.prerequisites = [...oldItem.node.prerequisites];
        newItem.risks = [...oldItem.node.risks];
        newItem.type = oldItem.node.type;
        newItem.sprintNumber = oldItem.node.sprintNumber;
        newItem.weekNumber = oldItem.node.weekNumber;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, ProjectWorkPackageEntity.New({ project: p.project }));
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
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
    var start = configuration?.startDate ? DateTime.fromISO(configuration.startDate) : DateTime.now();
    var end = configuration?.endDate ? DateTime.fromISO(configuration.endDate) : DateTime.now().plus({ 'year': 1 });
    var list: SprintInfo[] = [{ id: null, name: " - " }];
    var sn = 1;
    while (start < end) {
      var sprintEnd = start.plus({ week: configuration?.weeksPerSprint }).minus({ day: 1 });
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
      nodes={nodes as any}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectWorkPackageOperation.Save.key}
      deleteOperationKey={ProjectWorkPackageOperation.Delete.key}
      moveOperationKey={ProjectWorkPackageOperation.Move.key}
      createSiblingOperationKey={ProjectWorkPackageOperation.CreateSibling.key}
      extraButtons={[
        <button className='btn btn-sm btn-outline-secondary' onClick={e => {
          e.preventDefault();
          WorkPackageClient.API.exportWorkPackagesToExcel(p.project);
        }}>{PSCMessage.ExportToExcel.niceToString()}</button>,
        <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
          e.preventDefault();
          MessageModal.show({
            title: WorkPackageMessage.Summary.niceToString(),
            message: <WorkPackagesSummary projectId={p.project.id?.toString()!} workPackages={nodes.map(n => n.node)} configuration={configuration} />,
            size: 'lg',
            style: 'info',
            buttons: 'ok'
          })
        }}>{WorkPackageMessage.Summary.niceToString()}</button>
      ]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => {
        const node = ctx.value;
        const hasChild = nodes.some(n => is(n.node.parent, node));
        return (<div>
          <button className='btn btn-sm btn-outline-warning mt-1' title={WorkPackageMessage.Generate.niceToString()} onClick={e => {
            e.preventDefault();
            Operations.API.executeEntity(node, ProjectWorkPackageOperation.Generate).then(g => reloadNodes());
          }}><FontAwesomeIcon icon={"gear"} className='me-1' />{WorkPackageMessage.Generate.niceToString()}</button>
          <div className="row">
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectWorkPackageEntity.nicePropertyName(r => r.id)} readOnly />
            </div>
            <div className="col-sm-10">
              <AutoLine ctx={ctx.subCtx(r => r.title)} />
            </div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <EntityLine ctx={ctx.subCtx(g => g.parent)}
                itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
                findOptions={{
                  queryName: ProjectWorkPackageEntity,
                  orderOptions: [{ token: ProjectWorkPackageEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                    { token: ProjectWorkPackageEntity.token(g => g.project), value: node.project, frozen: true },
                    { token: ProjectWorkPackageEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                  ]
                }}
              />
              <FormGroup ctx={ctx.subCtx(wp => wp.sprintNumber)} >
                {inputId =>
                  <DropdownList
                    id={inputId}
                    className={classes(ctx.formControlClass)}
                    data={sprints}
                    dataKey={'id'}
                    textField='name'
                    defaultValue={node.sprintNumber ? sprints?.single(sp => sp.id == node.sprintNumber).name : undefined}
                    onChange={value => {
                      if (typeof value != 'string') {
                        node.sprintNumber = value.id;
                        node.modified = true;
                        forceUpdate();
                      }
                    }}
                  />}
              </FormGroup>
              <AutoLine ctx={ctx.subCtx(wp => wp.weekNumber)} onChange={e => {
                if (node.weekNumber && configuration?.weeksPerSprint && node.weekNumber > configuration.weeksPerSprint)
                  node.weekNumber = configuration.weeksPerSprint;
                forceUpdate();
              }} />
              <AutoLine ctx={ctx.subCtx(wp => wp.startDate)} readOnly />
              <AutoLine ctx={ctx.subCtx(wp => wp.endDate)} readOnly />
              <AutoLine ctx={ctx.subCtx(wp => wp.minimumEffort)} readOnly={hasChild ? true : undefined} />
              <AutoLine ctx={ctx.subCtx(wp => wp.riskDrivenEffort)} readOnly={hasChild ? true : undefined} />
              <AutoLine ctx={ctx.subCtx(wp => wp.plannedEffort)} readOnly />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(wp => wp.type)} />
              <EntityLine ctx={ctx.subCtx(wp => wp.assignedTo)}
                readOnly={hasChild ? true : undefined}
                itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
                findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(wp => wp.project), value: ctx.value.project, frozen: true }] }}
              />
              <EntityStrip ctx={ctx.subCtx(wp => wp.requirements)} vertical
                onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectRequirementEntity,
                  orderOptions: [{ token: ProjectRequirementEntity.token(wp => wp.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectRequirementEntity.token(wp => wp.project), value: ctx.value.project, frozen: true },
                    { token: ProjectRequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }}
              />
              <AutoLine ctx={ctx.subCtx(wp => wp.progress)} />
              <AutoLine ctx={ctx.subCtx(wp => wp.status)} readOnly />
              <EntityStrip ctx={ctx.subCtx(wp => wp.deliverables)} vertical
                onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectDeliverableEntity,
                  orderOptions: [{ token: ProjectDeliverableEntity.token(wp => wp.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectDeliverableEntity.token(wp => wp.project), value: node.project, frozen: true },
                    { token: ProjectDeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }}
              />
              <EntityStrip ctx={ctx.subCtx(wp => wp.risks)} vertical
                onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectRiskEntity,
                  filterOptions: [
                    { token: ProjectRiskEntity.token(wp => wp.project), value: node.project, frozen: true },
                  ]
                }}
              />
              <EntityStrip ctx={ctx.subCtx(wp => wp.prerequisites)} vertical
                onItemContainerHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                onItemHtmlAttributes={a => ({ style: { whiteSpace: 'nowrap', overflow: 'clip' } })}
                findOptions={{
                  queryName: ProjectWorkPackageEntity,
                  orderOptions: [{ token: ProjectWorkPackageEntity.token(wp => wp.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectWorkPackageEntity.token(wp => wp.project), value: node.project, frozen: true },
                    { token: ProjectWorkPackageEntity.token(wp => wp.entity).expression("Children").notAny(), value: node, frozen: true },
                    { token: ProjectWorkPackageEntity.token(wp => wp.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                    { token: ProjectWorkPackageEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  ]
                }}
              />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-6">
              <MultiFileLine ctx={ctx.subCtx(cr => cr.attachments)} readOnly={ctx.readOnly ? true : undefined} />
            </div>
            <div className="col-sm-6">
              <FileLine ctx={ctx.subCtx(cr => cr.generatedFile)} readOnly />
            </div>
          </div>

          <HtmlEditorLine ctx={ctx.subCtx(wp => wp.description)}
            small
            toolbarButtons={() => null}
            spellCheck
            htmlAttributes={{ style: { minHeight: 140 } }}
          />
          <HtmlEditorLine ctx={ctx.subCtx(wp => wp.purpose)}
            small
            toolbarButtons={() => null}
            spellCheck
            htmlAttributes={{ style: { minHeight: 140 } }}
          />


        </div>);
      }}
    />
  );
}

