import * as React from 'react'
import { AutoLine, CheckboxLine, EntityLine } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ProjectConstraintEntity, ProjectConstraintOperation } from '../Meros.Planning.PSC'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'

export default function ProjectConstrains(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ProjectConstraintEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<ProjectConstraintEntity>[]) => Finder.fetchEntities({
    queryName: ProjectConstraintEntity,
    filterOptions: [{ token: ProjectConstraintEntity.token(p => p.entity.project), value: p.project }]
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<ProjectConstraintEntity>>({ node: n }));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.description = oldItem.node.description;
        newItem.owner = oldItem.node.owner;
        newItem.otherInformation = oldItem.node.otherInformation;
        newItem.isEvent = oldItem.node.isEvent;
        newItem.eventDate = oldItem.node.eventDate;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, ProjectConstraintEntity.New({ project: p.project }));
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ProjectConstraintEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectConstraintOperation.Save.key}
      deleteOperationKey={ProjectConstraintOperation.Delete.key}
      moveOperationKey={ProjectConstraintOperation.Move.key}
      createSiblingOperationKey={ProjectConstraintOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => <div>
        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectConstraintEntity.nicePropertyName(r => r.id)} readOnly />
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
                queryName: ProjectConstraintEntity,
                orderOptions: [{ token: ProjectConstraintEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: ProjectConstraintEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: ProjectConstraintEntity.token(g => g.project), value: ctx.value.project, frozen: true },
                  { token: ProjectConstraintEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                ]
              }} />
          </div>
          <div className="col-sm-4">
            <ProjectMemberLine ctx={ctx.subCtx(g => g.owner)} project={ctx.value.project} />
          </div>
          <div className="col-sm-4">
            <AutoLine ctx={ctx.subCtx(g => g.eventDate)} />
            <CheckboxLine ctx={ctx.subCtx(g => g.isEvent)} readOnly={ctx.value.eventDate == null ? true : undefined} inlineCheckbox='block' />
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
