import * as React from 'react'
import { AutoLine, EntityLine } from '@framework/Lines'
import { useAPI, useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { GoalEntity, GoalMessage, GoalOperation,RequirementEntity } from '../Meros.PlanningProject.PSC'
import MemberLine from '../../../Meros.Project/Templates/MemberLine';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '@framework/TypeContext'
import PSCEditor, { applyOldData, nodeHasChanges, NodeInfo } from './PSCEditor'
import { softCast } from '@framework/Globals'
import { SearchValueLine } from '@framework/Search'
import { ProjectClient } from '../../../Meros.Project/ProjectClient'
import { PortfolioEntity } from '../../../Meros.Project/Portfolio/Meros.Project.Portfolio'

export default function GoalsPSC(p: { domain: Lite<IDomainEntity>, innerRef?: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => GoalEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  const parentDomain = Finder.useInDB(p.domain, "Entity.Parent", [p.domain]); 
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<GoalEntity>[]) => Finder.fetchEntities({
    queryName: GoalEntity,
    filterOptions: [
      { token: GoalEntity.token(p => p.entity.domain), value: p.domain },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<GoalEntity>>({ node: n }));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.description = oldItem.node.description;
        newItem.keyResults = oldItem.node.keyResults;
        newItem.deadline = oldItem.node.deadline;
        newItem.progress = oldItem.node.progress;
        newItem.appliesTo = oldItem.node.appliesTo;
        newItem.acceptedBy = oldItem.node.acceptedBy;
        newItem.otherInformation = oldItem.node.otherInformation;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });
    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, GoalEntity.New({ domain: p.domain }));
  }), [p.domain], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => nodeHasChanges(a.node)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined || parentDomain === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={GoalEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      domain={p.domain}
      saveOperationKey={GoalOperation.Save.key}
      deleteOperationKey={GoalOperation.Delete.key}
      moveOperationKey={GoalOperation.Move.key}
      createSiblingOperationKey={GoalOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => <div>
        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={GoalEntity.nicePropertyName(r => r.id)} readOnly />
          </div>
          <div className="col-sm-10">
            <AutoLine ctx={ctx.subCtx(r => r.title)} />
          </div>
        </div>

        <div className="row">
          <div className="col-sm-3">
            {!ctx.value.isNew && <SearchValueLine ctx={ctx} label={() => GoalMessage.UpdatingByGoals.niceToString()}
              searchControlProps={{ create: false }}
              findOptions={{
                queryName: GoalEntity,
                filterOptions: [{ token: GoalEntity.token(g => g.entity.appliesTo), value: ctx.value, frozen: true }]
              }} />}
          </div>
          {!PortfolioEntity.isLite(ctx.value.domain) && <div className="col-sm-3">
            <EntityLine ctx={ctx.subCtx(r => r.appliesTo)}
              itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }}
              createOnFind={false}
              readOnly={ctx.value.parent != null ? true : undefined}
              findOptions={{
                queryName: GoalEntity,
                filterOptions: [
                  { token: GoalEntity.token(g => g.entity.domain), value: parentDomain, frozen: true },
                  { token: GoalEntity.token(g => g.entity).expression("IsLeaf"), value: true, frozen: true },
                ]
              }} />
          </div>}
          <div className="col-sm-3">
            <AutoLine ctx={ctx.subCtx(r => r.progress)} />
          </div>
          <div className="col-sm-3">
            {!ctx.value.isNew && ProjectEntity.isLite(ctx.value.domain) && <SearchValueLine ctx={ctx} label={() => RequirementEntity.nicePluralName()}
              searchControlProps={{ create: false }}
              findOptions={{
                queryName: RequirementEntity,
                filterOptions: [{ token: RequirementEntity.token(g => g.entity.targetGoals).any(), value: ctx.value, frozen: true }]
              }} 
            />}          
          </div>
        </div>

        <div className="row">
          <div className="col-sm-3">
            <EntityLine ctx={ctx.subCtx(g => g.parent)} 
              createOnFind={false}
              itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
              findOptions={{
                queryName: GoalEntity,
                orderOptions: [{ token: GoalEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: GoalEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: GoalEntity.token(g => g.domain), value: ctx.value.domain, frozen: true },
                  ctx.value.routeId ? { token: GoalEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true } : undefined,
                ]
              }} />
          </div>
          <div className="col-sm-3">
            <MemberLine ctx={ctx.subCtx(g => g.acceptedBy)} project={ctx.value.domain} />
          </div>
          <div className="col-sm-3">
            <AutoLine ctx={ctx.subCtx(g => g.deadline)} />
          </div>
        </div>
        <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} 
          small
          toolbarButtons={() => null}
          htmlAttributes={{ style: { minHeight: 140 } }}
        />
        <HtmlEditorLine ctx={ctx.subCtx(g => g.keyResults)}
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

