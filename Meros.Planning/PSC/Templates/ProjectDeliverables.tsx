import * as React from 'react'
import { TypeContext, EntityLine, TextAreaLine, CheckboxLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectDeliverableEntity, ProjectDeliverableOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { renderBorderedText, renderFocusableItem, renderControlWithHelp, renderBorderedHtml } from '../PSCClient'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import PSCModal from './PSCModal'
import ProjectDeliverablesChart from './ProjectDeliverablesChart'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { PSCColumnRenderer } from './PSCEditor'


export default function ProjectDeliverables(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {
  var hasWriteAccess = React.useMemo(() => ProjectDeliverableEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectDeliverableEntity[]) => Finder.fetchEntities({
    queryName: ProjectDeliverableEntity,
    filterOptions: [
      { token: ProjectDeliverableEntity.token(p => p.entity.project), value: p.project },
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
        newItem.owner = oldItem.owner;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewDeliverable = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newDeliverable = prevNewDeliverable && prevNewDeliverable.saving != 'saved' ? prevNewDeliverable : ProjectDeliverableEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newDeliverable);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ProjectDeliverableEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectDeliverableOperation.Save.key}
      deleteOperationKey={ProjectDeliverableOperation.Delete.key}
      moveOperationKey={ProjectDeliverableOperation.Move.key}
      extraButtons={[
        <button className="btn btn-sm btn-outline-secondary " onClick={e => {
          e.preventDefault();
          PSCModal.show(ProjectDeliverableEntity.nicePluralName(), ref => <ProjectDeliverablesChart project={p.project} innerRef={ref} />)
        }}>
          <FontAwesomeIcon icon='chart-gantt' className='me-1' />{PSCMessage.Chart.niceToString()}
        </button>
      ]}
      hasWriteAccess={hasWriteAccess}
      isTree={true}
      extraColumns={p => {
        var ctx = p.ctx;
        var node = p.node;
        return (
          <>
            <td style={{ width: '30%', padding: '2px', backgroundColor: p.ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={p.forceUpdate}
                valueHtmlAttributes={{ style: { minHeight: 140 } }} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == p.clickedItem) :
                renderBorderedText(p.ctx.subCtx(g => g.title), p.setClickedItem, undefined, { minHeight: 140 })}
            </td>
            <td style={{ width: '10%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {renderControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)}
                onChange={p.forceUpdate}
                itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
                findOptions={{
                  queryName: ProjectDeliverableEntity,
                  orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectDeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                    { token: ProjectDeliverableEntity.token(g => g.project), value: p.node.project, frozen: true },
                    { token: ProjectDeliverableEntity.token(g => g.routeId), operation: 'NotStartsWith', value: p.node.routeId, frozen: true },
                  ]
                }} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.owner), <ProjectMemberLine ctx={ctx.subCtx(g => g.owner)} project={node.project} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.oneTimeOnly), <CheckboxLine ctx={ctx.subCtx(g => g.oneTimeOnly)} onChange={p.forceUpdate} inlineCheckbox='block' label='' />, p.connections, p.typeHelp)}
            </td>
            <td style={{ width: '29%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.description).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
                htmlAttributes={{ style: { minHeight: 140 } }}
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.description), p.setClickedItem, { minHeight: 140 })}
            </td>
            <td style={{ width: '20%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.otherInformation), <HtmlEditorLine ctx={ctx.subCtx(g => g.otherInformation)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.otherInformation).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
                htmlAttributes={{ style: { minHeight: 140 } }}
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.otherInformation).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.otherInformation), p.setClickedItem, { minHeight: 140 })}
            </td>
          </>);
      }}
    />
  );
}
