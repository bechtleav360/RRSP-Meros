import * as React from 'react'
import { TypeContext, EntityLine, TextAreaLine, CheckboxLine, AutoLine } from '@framework/Lines'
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
import PSCEditor from './PSCEditor'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'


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
      createSiblingOperationKey={ProjectDeliverableOperation.CreateSibling.key}
      extraButtons={[
        <button className="btn btn-sm btn-outline-secondary " onClick={e => {
          e.preventDefault();
          PSCModal.show(ProjectDeliverableEntity.nicePluralName(), ref => <ProjectDeliverablesChart project={p.project} innerRef={ref} />)
        }}>
          <FontAwesomeIcon icon='chart-gantt' className='me-1' />{PSCMessage.Chart.niceToString()}
        </button>
      ]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => <div>
        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectDeliverableEntity.nicePropertyName(r => r.id)} readOnly />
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
                queryName: ProjectDeliverableEntity,
                orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: ProjectDeliverableEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: ProjectDeliverableEntity.token(g => g.project), value: ctx.value.project, frozen: true },
                  { token: ProjectDeliverableEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                ]
              }} />
          </div>
          <div className="col-sm-6">
            <ProjectMemberLine ctx={ctx.subCtx(g => g.owner)} project={ctx.value.project} />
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
