import * as React from 'react'
import { EntityLine, AutoLine } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, DeliverableEntity, DeliverableOperation } from '../Meros.PlanningProject.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MemberLine from '../../../Meros.Project/Templates/MemberLine';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import PSCModal from './PSCModal'
import DeliverablesChart from './DeliverablesChart'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'
import { SearchValueLine } from '@framework/Search';
import { ProjectWorkPackageEntity } from '../../WorkPackage/Meros.PlanningProject.WorkPackage';


export default function DeliverablesPSC(p: { domain: Lite<IDomainEntity>, innerRef?: React.Ref<IHasChanges> }): React.JSX.Element {
  var hasWriteAccess = React.useMemo(() => DeliverableEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<DeliverableEntity>[]) => Finder.fetchEntities({
    queryName: DeliverableEntity,
    filterOptions: [
      { token: DeliverableEntity.token(p => p.entity.domain), value: p.domain },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<DeliverableEntity>>({ node: n }));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.description = oldItem.node.description;
        newItem.owner = oldItem.node.owner;
        newItem.otherInformation = oldItem.node.otherInformation;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, DeliverableEntity.New({ domain: p.domain }));
  }), [p.domain], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={DeliverableEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      domain={p.domain}
      saveOperationKey={DeliverableOperation.Save.key}
      deleteOperationKey={DeliverableOperation.Delete.key}
      moveOperationKey={DeliverableOperation.Move.key}
      createSiblingOperationKey={DeliverableOperation.CreateSibling.key}
      extraButtons={[
        <button type="button" className="btn btn-sm btn-outline-secondary " onClick={e => {
          e.preventDefault();
          PSCModal.show(DeliverableEntity.nicePluralName(), ref => <DeliverablesChart domain={p.domain} innerRef={ref} />)
        }}>
          <FontAwesomeIcon aria-hidden={true} icon='chart-gantt' className='me-1' />{PSCMessage.Chart.niceToString()}
        </button>
      ]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => <div>
        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={DeliverableEntity.nicePropertyName(r => r.id)} readOnly />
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
                queryName: DeliverableEntity,
                orderOptions: [{ token: DeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: DeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: DeliverableEntity.token(g => g.domain), value: ctx.value.domain, frozen: true },
                  { token: DeliverableEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                ]
              }} />
          </div>
          <div className="col-sm-4">
            <MemberLine ctx={ctx.subCtx(g => g.owner)} project={ctx.value.domain} />
          </div>
          <div className="col-sm-4">
            {!ctx.value.isNew && <SearchValueLine ctx={ctx} label={() => ProjectWorkPackageEntity.nicePluralName()}
              searchControlProps={{ create: false }}
              findOptions={{
                queryName: ProjectWorkPackageEntity,
                filterOptions: [{ token: ProjectWorkPackageEntity.token(g => g.entity.deliverables).any(), value: ctx.value, frozen: true }]
              }} 
            />}          
          </div>
        </div>
        <HtmlEditorLine ctx={ctx.subCtx(g => g.description)}
          small
          toolbarButtons={() => null}
          htmlAttributes={{ style: { minHeight: 140 } }}
        />

        <HtmlEditorLine ctx={ctx.subCtx(g => g.otherInformation)}
          small
          toolbarButtons={() => null}
          htmlAttributes={{ style: { minHeight: 140 } }}
        />

      </div>}
    />
  );
}
