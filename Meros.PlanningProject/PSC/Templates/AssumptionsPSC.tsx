import * as React from 'react'
import { AutoLine, CheckboxLine, EntityLine } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { AssumptionEntity, AssumptionOperation } from '../Meros.PlanningProject.PSC'
import MemberLine from '../../../Meros.Project/Templates/MemberLine';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'

export default function Assumptions(p: { domain: Lite<IDomainEntity>, innerRef?: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => AssumptionEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<AssumptionEntity>[]) => Finder.fetchEntities({
    queryName: AssumptionEntity,
    filterOptions: [
      { token: AssumptionEntity.token(p => p.entity.domain), value: p.domain }
    ]
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<AssumptionEntity>>({ node: n }));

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

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, AssumptionEntity.New({ domain: p.domain }));
  }), [p.domain], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={AssumptionEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      domain={p.domain}
      saveOperationKey={AssumptionOperation.Save.key}
      deleteOperationKey={AssumptionOperation.Delete.key}
      moveOperationKey={AssumptionOperation.Move.key}
      createSiblingOperationKey={AssumptionOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => <div>
        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={AssumptionEntity.nicePropertyName(r => r.id)} readOnly />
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
                queryName: AssumptionEntity,
                orderOptions: [{ token: AssumptionEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: AssumptionEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: AssumptionEntity.token(g => g.domain), value: ctx.value.domain, frozen: true },
                  { token: AssumptionEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                ]
              }} />
            <AutoLine ctx={ctx.subCtx(g => g.deadline)} />
          </div>
          <div className="col-sm-4">
            <MemberLine ctx={ctx.subCtx(g => g.validatedBy)} project={ctx.value.domain} />
            <AutoLine ctx={ctx.subCtx(g => g.validationStatus)} />
          </div>
          <div className="col-sm-4">
            <CheckboxLine ctx={ctx.subCtx(g => g.isRisk)} inlineCheckbox='block' />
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
