import * as React from 'react'
import { AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, is } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { ServiceTemplateEntity, ServiceTemplateOperation, ServiceEstimationModel } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { renderBorderedText, renderFocusableItem, renderControlWithHelp, renderBorderedHtml } from '../PSCClient'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor from './PSCEditor'

export function ServiceTemplates(p: { innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ServiceTemplateEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ServiceTemplateEntity[]) => Finder.fetchEntities({
    queryName: ServiceTemplateEntity,
    filterOptions: [
      { token: ServiceTemplateEntity.token(p => p.entity.project), value: null },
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
        newItem.estimation = oldItem.estimation;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && prevNewNode.saving != 'saved' ? prevNewNode : ServiceTemplateEntity.New();
    if (hasWriteAccess)
      list.push(newNode);
    return list;
  }), [], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ServiceTemplateEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={null}
      saveOperationKey={ServiceTemplateOperation.Save.key}
      deleteOperationKey={ServiceTemplateOperation.Delete.key}
      moveOperationKey={ServiceTemplateOperation.Move.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      isTree={true}
      extraColumns={p => {
        var ctx = p.ctx;
        var node = p.node;
        const hasChild = nodes.some(n => is(n.parent, node));
        return (
          <>

            <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }}  >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={p.forceUpdate} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == p.clickedItem) : renderBorderedText(ctx.subCtx(g => g.title), p.setClickedItem, undefined, { minHeight: 52 })}
            </td>
            <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {renderControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)}
                itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
                findOptions={{
                  queryName: ServiceTemplateEntity,
                  orderOptions: [{ token: ServiceTemplateEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ServiceTemplateEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                    { token: ServiceTemplateEntity.token(g => g.entity.project), value: null, frozen: true },
                    { token: ServiceTemplateEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                  ]
                }} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
              {renderControlWithHelp(node, ctx.subCtx(g => g.estimation), <AutoLine ctx={ctx.subCtx(g => g.estimation)} onChange={p.forceUpdate}
                readOnly={hasChild ? true : undefined}
                extraButtons={() => p.parentProps.hasWriteAccess && !hasChild && < button onClick={async e => {
                  e.preventDefault();
                  var model = ServiceEstimationModel.New();
                  Navigator.view(model).then(m => {
                    if (!m)
                      return;
                    node.estimation = m.totalValue;
                    node.modified = true;
                    p.forceUpdate();
                  });
                }} className="sf-line-button input-group-text" >
                  <FontAwesomeIcon icon="ellipsis" />
                </button>}

              />, p.connections, p.typeHelp)}
            </td>
            <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.description).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.description), p.setClickedItem, { minHeight: 52 })}
            </td>
            <td style={{ width: '22%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.otherInformation), <HtmlEditorLine ctx={ctx.subCtx(g => g.otherInformation)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.otherInformation).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.otherInformation).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.otherInformation), p.setClickedItem, { minHeight: 52 })}
            </td>
          </>
        );
      }}
    />
  );
}


