import * as React from 'react'
import { AutoLine, EntityLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, is } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { ServiceTemplateEntity, ServiceTemplateOperation, ServiceEstimationModel } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'

export function ServiceTemplates(p: { innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  const forceUpdate = useForceUpdate();
  var hasWriteAccess = React.useMemo(() => ServiceTemplateEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<ServiceTemplateEntity>[]) => Finder.fetchEntities({
    queryName: ServiceTemplateEntity,
    filterOptions: [
      { token: ServiceTemplateEntity.token(p => p.entity.project), value: null },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<ServiceTemplateEntity>>({ node: n }));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.description = oldItem.node.description;
        newItem.estimation = oldItem.node.estimation;
        newItem.otherInformation = oldItem.node.otherInformation;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, ServiceTemplateEntity.New());
  }), [], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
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
      createSiblingOperationKey={ServiceTemplateOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => <div>
        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ServiceTemplateEntity.nicePropertyName(r => r.id)} readOnly />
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
                queryName: ServiceTemplateEntity,
                orderOptions: [{ token: ServiceTemplateEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: ServiceTemplateEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: ServiceTemplateEntity.token(g => g.entity.project), value: null, frozen: true },
                  { token: ServiceTemplateEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                ]
              }} />
          </div>
          <div className="col-sm-6">
            <AutoLine ctx={ctx.subCtx(g => g.estimation)}
              readOnly={nodes.some(n => is(n.node.parent, ctx.value)) ? true : undefined}
              extraButtons={() => hasWriteAccess && !nodes.some(n => is(n.node.parent, ctx.value)) && <button onClick={async e => {
                e.preventDefault();
                var model = ServiceEstimationModel.New();
                Navigator.view(model).then(m => {
                  if (!m)
                    return;
                  ctx.value.estimation = m.totalValue;
                  ctx.value.modified = true;
                  forceUpdate();
                });
              }} className="sf-line-button input-group-text" >
                <FontAwesomeIcon icon="ellipsis" />
              </button>}
            />
          </div>
        </div>
        <HtmlEditorLine ctx={ctx.subCtx(s => s.description)}
          small
          toolbarButtons={() => null}
          spellCheck
          htmlAttributes={{ style: { minHeight: 140 } }}
        />
        <HtmlEditorLine ctx={ctx.subCtx(s => s.otherInformation)}
          small
          toolbarButtons={() => null}
          spellCheck
          htmlAttributes={{ style: { minHeight: 140 } }}
        />
      </div>}
    />
  );
}


