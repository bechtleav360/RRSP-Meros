import * as React from 'react'
import { AutoLine, EntityCombo } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity, ProjectMessage } from '../../../Meros.Project/Meros.Project'
import { ChangeRequestMessage, ProjectChangeRequestCommentEntity, ProjectChangeRequestEntity, ProjectChangeRequestOperation } from '../Meros.Planning.PSC'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { Constructor } from '../../../../Framework/Signum/React/Constructor'
import { FileLine, MultiFileLine } from '../../../../Framework/Extensions/Signum.Files/Files'
import { Operations } from '../../../../Framework/Signum/React/Operations'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { SearchValueLine } from '../../../../Framework/Signum/React/Search'
import { softCast } from '../../../../Framework/Signum/React/Globals'

export default function ProjectChangeRequests(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ProjectChangeRequestEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<ProjectChangeRequestEntity>[]) => Finder.fetchEntities({
    queryName: ProjectChangeRequestEntity,
    filterOptions: [
      { token: ProjectChangeRequestEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(async list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<ProjectChangeRequestEntity>>({ node: n }));
    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.requestDate = oldItem.node.requestDate;
        newItem.priority = oldItem.node.priority;
        newItem.status = oldItem.node.status;
        newItem.exactCost = oldItem.node.exactCost;
        newItem.costEstimate = oldItem.node.costEstimate;
        newItem.generatedFile = oldItem.node.generatedFile;
        newItem.attachments = [...oldItem.node.attachments];
        newItem.affectedComponentsOrSystems = oldItem.node.affectedComponentsOrSystems;
        newItem.affectedThirdPartySystems = oldItem.node.affectedThirdPartySystems;
        newItem.plannedReleaseDate = oldItem.node.plannedReleaseDate;
        newItem.implementationRisks = oldItem.node.implementationRisks;
        newItem.nonImplementationRisks = oldItem.node.nonImplementationRisks;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });
    var node = await Constructor.construct(ProjectChangeRequestEntity, { project: p.project });
    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, node!);
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ProjectChangeRequestEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectChangeRequestOperation.Save.key}
      deleteOperationKey={ProjectChangeRequestOperation.Delete.key}
      moveOperationKey={ProjectChangeRequestOperation.Move.key}
      createSiblingOperationKey={ProjectChangeRequestOperation.CreateSibling.key}
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => {
        return (
          <div>
            <button className='btn btn-sm btn-outline-warning mt-1' title={ChangeRequestMessage.Generate.niceToString()} onClick={e => {
              e.preventDefault();
              Operations.API.executeEntity(ctx.value, ProjectChangeRequestOperation.Generate).then(g => reloadNodes());
            }}><FontAwesomeIcon icon={"gear"} className='me-1' />{ChangeRequestMessage.Generate.niceToString()}</button>
            <div className="row">
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectChangeRequestEntity.nicePropertyName(r => r.id)} readOnly />
              </div>
              <div className="col-sm-10">
                <AutoLine ctx={ctx.subCtx(r => r.title)} />
              </div>
            </div>

            <div className="row">
              <div className="col-sm-6">
                <AutoLine ctx={ctx.subCtx(cr => cr.requestDate)} />
                <AutoLine ctx={ctx.subCtx(cr => cr.priority)} />
                <AutoLine ctx={ctx.subCtx(cr => cr.status)} />
              </div>
              <div className="col-sm-6">
                <AutoLine ctx={ctx.subCtx(cr => cr.plannedReleaseDate)} />
                <EntityCombo ctx={ctx.subCtx(cr => cr.costEstimate)} extraButtons={vl => <span className="input-group-text">{ProjectMessage.PD.niceToString()}</span>} />
                <AutoLine ctx={ctx.subCtx(cr => cr.exactCost)} />
                {!ctx.value.isNew && <SearchValueLine ctx={ctx.subCtx({ formGroupStyle: 'Basic' })} label={ChangeRequestMessage.Comments.niceToString()}
                  findOptions={{
                    queryName: ProjectChangeRequestCommentEntity,
                    filterOptions: [{ token: ProjectChangeRequestCommentEntity.token(a => a.changeRequest), value: ctx.value, frozen: true }]
                  }} />}
              </div>
            </div>

            <div className="row">
              <div className="col-sm-6">
                <MultiFileLine ctx={ctx.subCtx(cr => cr.attachments)} readOnly={ctx.readOnly} />
              </div>
              <div className="col-sm-6">
                <FileLine ctx={ctx.subCtx(cr => cr.generatedFile)} readOnly />
              </div>
            </div>


            <HtmlEditorLine ctx={ctx.subCtx(cr => cr.summary)}
              small
              toolbarButtons={() => null}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />

            <HtmlEditorLine ctx={ctx.subCtx(cr => cr.affectedComponentsOrSystems)}
              small
              toolbarButtons={() => null}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />

            <HtmlEditorLine ctx={ctx.subCtx(cr => cr.affectedThirdPartySystems)}
              small
              toolbarButtons={() => null}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />

            <HtmlEditorLine ctx={ctx.subCtx(cr => cr.implementationRisks)}
              small
              toolbarButtons={() => null}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />

            <HtmlEditorLine ctx={ctx.subCtx(cr => cr.nonImplementationRisks)}
              small
              toolbarButtons={() => null}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />
          </div>
        );
      }}
    />
  );
}

