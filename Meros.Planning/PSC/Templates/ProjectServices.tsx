import * as React from 'react'
import { AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, is } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ProjectServiceEntity, ProjectServiceOperation, ServiceEstimationModel } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { renderBorderedText, renderFocusableItem, renderControlWithHelp, renderBorderedHtml } from '../PSCClient'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import { PlanningRoleEntity } from '../../Base/Meros.Planning.Base'
import PSCEditor from './PSCEditor'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'

export function ProjectServices(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  const forceUpdate = useForceUpdate();
  var hasWriteAccess = React.useMemo(() => ProjectServiceEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectServiceEntity[]) => Finder.fetchEntities({
    queryName: ProjectServiceEntity,
    filterOptions: [
      { token: ProjectServiceEntity.token(p => p.entity.project), value: p.project },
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
        newItem.assignedTo = oldItem.assignedTo;
        newItem.estimation = oldItem.estimation;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && prevNewNode.saving != 'saved' ? prevNewNode : ProjectServiceEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newNode);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  function handleImport(e: React.MouseEvent) {
    e.preventDefault();
    Operations.API.executeLite(p.project, ProjectServiceOperation.ImportServiceTemplate).then(r => {
      Operations.notifySuccess();
      reloadNodes();
    });
  }

  return (
    <PSCEditor
      type={ProjectServiceEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectServiceOperation.Save.key}
      deleteOperationKey={ProjectServiceOperation.Delete.key}
      moveOperationKey={ProjectServiceOperation.Move.key}
      createSiblingOperationKey={ProjectServiceOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => {
        return (
          <div>
            <div className="row">
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectServiceEntity.nicePropertyName(r => r.id)} readOnly />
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
                    queryName: ProjectServiceEntity,
                    orderOptions: [{ token: ProjectServiceEntity.token(g => g.routeId), orderType: 'Ascending' }],
                    filterOptions: [
                      { token: ProjectServiceEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                      { token: ProjectServiceEntity.token(g => g.project), value: ctx.value.project, frozen: true },
                      { token: ProjectServiceEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                    ]
                  }} />
                <EntityLine ctx={ctx.subCtx(g => g.assignedTo)}
                  findOptions={{
                    queryName: PlanningRoleEntity,
                    filterOptions: [{ token: PlanningRoleEntity.token(u => u.project), value: ctx.value.project, frozen: true }]
                  }}
                />
              </div>
              <div className="col-sm-6">
                <AutoLine ctx={ctx.subCtx(g => g.estimation)}
                  readOnly={nodes.some(n => is(n.parent, ctx.value)) ? true : undefined}
                  extraButtons={() => hasWriteAccess && !nodes.some(n => is(n.parent, ctx.value)) && <button onClick={async e => {
                    e.preventDefault();
                    var model = ServiceEstimationModel.New({ project: ctx.value.project });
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

          </div>);
      }}
    />
  );
}
