import * as React from 'react'
import { AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ProjectGoalEntity, ProjectGoalOperation } from '../Meros.Planning.PSC'
import { renderBorderedText, renderFocusableItem, renderControlWithHelp, renderBorderedHtml } from '../PSCClient'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor from './PSCEditor'

export default function ProjectGoals(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ProjectGoalEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectGoalEntity[]) => Finder.fetchEntities({
    queryName: ProjectGoalEntity,
    filterOptions: [
      { token: ProjectGoalEntity.token(p => p.entity.project), value: p.project },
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
        newItem.keyResults = oldItem.keyResults;
        newItem.deadline = oldItem.deadline;
        newItem.acceptedBy = oldItem.acceptedBy;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewGoal = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newGoal = prevNewGoal && prevNewGoal.saving != 'saved' ? prevNewGoal : ProjectGoalEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newGoal);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ProjectGoalEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectGoalOperation.Save.key}
      deleteOperationKey={ProjectGoalOperation.Delete.key}
      moveOperationKey={ProjectGoalOperation.Move.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      isTree={true}
      extraColumns={p => {
        var ctx = p.ctx;
        var node = p.node;
        return (<>
          <td style={{ width: '24%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={p.forceUpdate}
              valueHtmlAttributes={{ style: { minHeight: 140 } }} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == p.clickedItem) :
              renderBorderedText(ctx.subCtx(g => g.title), p.setClickedItem, undefined, { minHeight: 140 })}
          </td>
          <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {renderControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)} onChange={p.forceUpdate}
              itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
              findOptions={{
                queryName: ProjectGoalEntity,
                orderOptions: [{ token: ProjectGoalEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: ProjectGoalEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: ProjectGoalEntity.token(g => g.project), value: node.project, frozen: true },
                  { token: ProjectGoalEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                ]
              }} />, p.connections, p.typeHelp)}
            {renderControlWithHelp(node, ctx.subCtx(g => g.deadline), <AutoLine ctx={ctx.subCtx(g => g.deadline)} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
            {renderControlWithHelp(node, ctx.subCtx(g => g.acceptedBy), <ProjectMemberLine ctx={ctx.subCtx(g => g.acceptedBy)} project={node.project} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
          </td>
          <td style={{ width: '22%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={p.forceUpdate}
              initiallyFocused={ctx.subCtx(g => g.description).niceName() == p.clickedItem}
              small
              toolbarButtons={() => <div />}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.description), p.setClickedItem, { minHeight: 140 })}
          </td>
          <td style={{ width: '18%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.keyResults), <HtmlEditorLine ctx={ctx.subCtx(g => g.keyResults)} onBlur={p.forceUpdate}
              initiallyFocused={ctx.subCtx(g => g.keyResults).niceName() == p.clickedItem}
              small
              toolbarButtons={() => <div />}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />, p.connections, p.typeHelp), ctx.subCtx(g => g.keyResults).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.keyResults), p.setClickedItem, { minHeight: 140 })}
          </td>
          <td style={{ width: '18%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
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

