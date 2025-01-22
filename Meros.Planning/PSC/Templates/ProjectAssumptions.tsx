import * as React from 'react'
import { AutoLine, CheckboxLine, EntityLine } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ProjectAssumptionEntity, ProjectAssumptionOperation } from '../Meros.Planning.PSC'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'

export default function ProjectAssumptions(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ProjectAssumptionEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<ProjectAssumptionEntity>[]) => Finder.fetchEntities({
    queryName: ProjectAssumptionEntity,
    filterOptions: [
      { token: ProjectAssumptionEntity.token(p => p.entity.project), value: p.project }
    ]
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<ProjectAssumptionEntity>>({ node: n }));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.description = oldItem.node.description;
        newItem.validatedBy = oldItem.node.validatedBy;
        newItem.deadline = oldItem.node.deadline;
        newItem.validationStatus = oldItem.node.validationStatus;
        newItem.otherInformation = oldItem.node.otherInformation;
        newItem.isRisk = oldItem.node.isRisk;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, ProjectAssumptionEntity.New({ project: p.project }));
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ProjectAssumptionEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectAssumptionOperation.Save.key}
      deleteOperationKey={ProjectAssumptionOperation.Delete.key}
      moveOperationKey={ProjectAssumptionOperation.Move.key}
      createSiblingOperationKey={ProjectAssumptionOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => <div>
        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectAssumptionEntity.nicePropertyName(r => r.id)} readOnly />
          </div>
          <div className="col-sm-10">
            <AutoLine ctx={ctx.subCtx(r => r.title)} />
          </div>
        </div>
        <div className="row">
          <div className="col-sm-4">
            <EntityLine ctx={ctx.subCtx(g => g.parent)}
              itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
              findOptions={{
                queryName: ProjectAssumptionEntity,
                orderOptions: [{ token: ProjectAssumptionEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: ProjectAssumptionEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: ProjectAssumptionEntity.token(g => g.project), value: ctx.value.project, frozen: true },
                  { token: ProjectAssumptionEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                ]
              }} />
            <AutoLine ctx={ctx.subCtx(g => g.deadline)} />
          </div>
          <div className="col-sm-4">
            <ProjectMemberLine ctx={ctx.subCtx(g => g.validatedBy)} project={ctx.value.project} />
            <AutoLine ctx={ctx.subCtx(g => g.validationStatus)} />
          </div>
          <div className="col-sm-4">
            <CheckboxLine ctx={ctx.subCtx(g => g.isRisk)} inlineCheckbox='block' />
          </div>
        </div>
        <HtmlEditorLine ctx={ctx.subCtx(g => g.description)}
          small
          toolbarButtons={() => null}
          spellCheck
          htmlAttributes={{ style: { minHeight: 140 } }}
        />
        <HtmlEditorLine ctx={ctx.subCtx(g => g.otherInformation)}
          small
          toolbarButtons={() => null}
          spellCheck
          htmlAttributes={{ style: { minHeight: 140 } }}
        />
      </div>}
    />
  );
}
