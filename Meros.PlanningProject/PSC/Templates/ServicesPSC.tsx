import * as React from 'react'
import { AutoLine, EntityLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, is } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ServiceEntity, ServiceOperation, ServiceEstimationModel } from '../Meros.PlanningProject.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import { PlanningRoleEntity } from '../../Base/Meros.PlanningProject.Base'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'

export default function ServicesPSC(p: { domain: Lite<IDomainEntity>, innerRef?: React.Ref<IHasChanges> }): React.JSX.Element {

  const forceUpdate = useForceUpdate();
  var hasWriteAccess = React.useMemo(() => ServiceEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<ServiceEntity>[]) => Finder.fetchEntities({
    queryName: ServiceEntity,
    filterOptions: [
      { token: ServiceEntity.token(p => p.entity.domain), value: p.domain },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<ServiceEntity>>({ node: n }));
    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.description = oldItem.node.description;
        newItem.assignedTo = oldItem.node.assignedTo;
        newItem.estimation = oldItem.node.estimation;
        newItem.otherInformation = oldItem.node.otherInformation;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, ServiceEntity.New({ domain: p.domain }));
  }), [p.domain], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  function handleImport(e: React.MouseEvent) {
    e.preventDefault();
    Operations.API.executeLite(p.domain, ServiceOperation.ImportServiceTemplate).then(r => {
      Operations.notifySuccess();
      reloadNodes();
    });
  }

  return (
    <PSCEditor
      type={ServiceEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      domain={p.domain}
      saveOperationKey={ServiceOperation.Save.key}
      deleteOperationKey={ServiceOperation.Delete.key}
      moveOperationKey={ServiceOperation.Move.key}
      createSiblingOperationKey={ServiceOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => {
        return (
          <div>
            <div className="row">
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ServiceEntity.nicePropertyName(r => r.id)} readOnly />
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
                    queryName: ServiceEntity,
                    orderOptions: [{ token: ServiceEntity.token(g => g.routeId), orderType: 'Ascending' }],
                    filterOptions: [
                      { token: ServiceEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                      { token: ServiceEntity.token(g => g.domain), value: ctx.value.domain, frozen: true },
                      { token: ServiceEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                    ]
                  }} />
                <EntityLine ctx={ctx.subCtx(g => g.assignedTo)}
                  findOptions={{
                    queryName: PlanningRoleEntity,
                    filterOptions: [{ token: PlanningRoleEntity.token(u => u.project), value: ctx.value.domain, frozen: true }]
                  }}
                />
              </div>
              <div className="col-sm-6">
                <AutoLine ctx={ctx.subCtx(g => g.estimation)}
                  readOnly={nodes.some(n => is(n.node.parent, ctx.value)) ? true : undefined}
                  extraButtons={() => hasWriteAccess && !nodes.some(n => is(n.node.parent, ctx.value)) && <button onClick={async e => {
                    e.preventDefault();
                    var model = ServiceEstimationModel.New({ domain: ctx.value.domain });
                    Navigator.view(model).then(m => {
                      if (!m)
                        return;
                      ctx.value.estimation = m.totalValue;
                      ctx.value.modified = true;
                      forceUpdate();
                    });
                  }} className="sf-line-button input-group-text" >
                    <FontAwesomeIcon aria-hidden={true} icon="ellipsis" />
                  </button>}
                />
              </div>
            </div>
            <HtmlEditorLine ctx={ctx.subCtx(s => s.description)}
              small
              toolbarButtons={() => null}
              htmlAttributes={{ style: { minHeight: 140 } }}
            />
            <HtmlEditorLine ctx={ctx.subCtx(s => s.otherInformation)}
              small
              toolbarButtons={() => null}
              htmlAttributes={{ style: { minHeight: 140 } }}
            />

          </div>);
      }}
    />
  );
}
