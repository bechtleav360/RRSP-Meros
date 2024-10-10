import * as React from 'react'
import { AutoLine, EntityCombo, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPIWithReload } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ChangeRequestMessage, ProjectChangeRequestCommentEntity, ProjectChangeRequestEntity, ProjectChangeRequestOperation, PSCMessage } from '../Meros.Planning.PSC'
import { renderBorderedText, renderFocusableItem, renderControlWithHelp, renderBorderedHtml } from '../PSCClient'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor from './PSCEditor'
import { Constructor } from '../../../../Framework/Signum/React/Constructor'
import { FileLine, MultiFileLine } from '../../../../Framework/Extensions/Signum.Files/Files'
import { Operations } from '../../../../Framework/Signum/React/Operations'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { SearchValueLine } from '../../../../Framework/Signum/React/Search'

export default function ProjectChangeRequests(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ProjectChangeRequestEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectChangeRequestEntity[]) => Finder.fetchEntities({
    queryName: ProjectChangeRequestEntity,
    filterOptions: [
      { token: ProjectChangeRequestEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(async list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.title = oldItem.title;
        newItem.parent = oldItem.parent;
        newItem.requestDate = oldItem.requestDate;
        newItem.priority = oldItem.priority;
        newItem.status = oldItem.status;
        newItem.exactCost = oldItem.exactCost;
        newItem.costEstimate = oldItem.costEstimate;
        newItem.generatedFile = oldItem.generatedFile;
        newItem.attachments = [...oldItem.attachments];
        newItem.affectedComponentsOrSystems = oldItem.affectedComponentsOrSystems;
        newItem.affectedThirdPartySystems = oldItem.affectedThirdPartySystems;
        newItem.plannedReleaseDate = oldItem.plannedReleaseDate;
        newItem.implementationRisks = oldItem.implementationRisks;
        newItem.nonImplementationRisks = oldItem.nonImplementationRisks;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewChangeRequest = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newChangeRequest = prevNewChangeRequest && prevNewChangeRequest.saving != 'saved' ? prevNewChangeRequest : await Constructor.construct(ProjectChangeRequestEntity, { project: p.project });
    if (hasWriteAccess && newChangeRequest)
      list.push(newChangeRequest);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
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
      extraButtons={[]}
      hasWriteAccess={hasWriteAccess}
      isTree={false}
      rowExtraButtons={p => [<button className = 'btn btn-sm btn-outline-warning w-100 mt-1' title = { ChangeRequestMessage.Generate.niceToString() } onClick = { e => {
        e.preventDefault();
        Operations.API.executeEntity(p.node, ProjectChangeRequestOperation.Generate).then(g => p.parentProps.reloadNodes());
      }}><FontAwesomeIcon icon={"gear"} className='me-1' />{ChangeRequestMessage.Generate.niceToString()}</button> ]}
      extraColumns={p => {
        var ctx = p.ctx;
        var node = p.node;
        return (<>
          <td style={{ width: '20%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={p.forceUpdate}
              valueHtmlAttributes={{ style: { minHeight: 60 } }} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == p.clickedItem) :
                renderBorderedText(ctx.subCtx(g => g.title), p.setClickedItem, undefined, { minHeight: 60 })}
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.attachments), <MultiFileLine ctx={ctx.subCtx(cr => cr.attachments)} readOnly={!p.editMode} />, p.connections, p.typeHelp, { minHeight: 100 + node.attachments.length * 31 })}
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.generatedFile), <FileLine ctx={ctx.subCtx(cr => cr.generatedFile)} readOnly />, p.connections, p.typeHelp)}
          </td>
          <td style={{ width: '21%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(cr => cr.summary), <HtmlEditorLine ctx={ctx.subCtx(cr => cr.summary)} onBlur={p.forceUpdate}
              initiallyFocused={ctx.subCtx(cr => cr.summary).niceName() == p.clickedItem}
              small
              toolbarButtons={() => <div />}
              spellCheck
              htmlAttributes={{ style: { minHeight: 140 } }}
            />, p.connections, p.typeHelp), ctx.subCtx(cr => cr.summary).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(cr => cr.summary), p.setClickedItem, { minHeight: 140 })}
          </td>
          <td style={{ width: '8%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.requestDate), <AutoLine ctx={ctx.subCtx(cr => cr.requestDate)} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.priority), <AutoLine ctx={ctx.subCtx(cr => cr.priority)} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.plannedReleaseDate), <AutoLine ctx={ctx.subCtx(cr => cr.plannedReleaseDate)} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
          </td>
          <td style={{ width: '10%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.status), <AutoLine ctx={ctx.subCtx(cr => cr.status)} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.costEstimate), <EntityCombo ctx={ctx.subCtx(cr => cr.costEstimate)} onChange={p.forceUpdate}
              extraButtons={vl => <span className="input-group-text">{ChangeRequestMessage.PD.niceToString()}</span>}
            />, p.connections, p.typeHelp)}
            {renderControlWithHelp(node, ctx.subCtx(cr => cr.exactCost), <AutoLine ctx={ctx.subCtx(cr => cr.exactCost)} onChange={p.forceUpdate} />, p.connections, p.typeHelp)}
            {!node.isNew && <SearchValueLine ctx={ctx.subCtx({ formGroupStyle: 'Basic' })} label={ChangeRequestMessage.Comments.niceToString()}
              findOptions={{
                queryName: ProjectChangeRequestCommentEntity,
                filterOptions: [{ token: ProjectChangeRequestCommentEntity.token(a => a.changeRequest), value: ctx.value, frozen: true }]
              }} />}
          </td>
          <td style={{ width: '15%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(cr => cr.affectedComponentsOrSystems), <HtmlEditorLine ctx={ctx.subCtx(cr => cr.affectedComponentsOrSystems)} onBlur={p.forceUpdate}
              initiallyFocused={ctx.subCtx(cr => cr.affectedComponentsOrSystems).niceName() == p.clickedItem}
              small
              toolbarButtons={() => <div />}
              spellCheck
            />, p.connections, p.typeHelp), ctx.subCtx(cr => cr.affectedComponentsOrSystems).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(cr => cr.affectedComponentsOrSystems), p.setClickedItem, { minHeight: 52 })}
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(cr => cr.affectedThirdPartySystems), <HtmlEditorLine ctx={ctx.subCtx(cr => cr.affectedThirdPartySystems)} onBlur={p.forceUpdate}
              initiallyFocused={ctx.subCtx(cr => cr.affectedThirdPartySystems).niceName() == p.clickedItem}
              small
              toolbarButtons={() => <div />}
              spellCheck
            />, p.connections, p.typeHelp), ctx.subCtx(cr => cr.affectedThirdPartySystems).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(cr => cr.affectedThirdPartySystems), p.setClickedItem, { minHeight: 52 })}
          </td>
          <td style={{ width: '15%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(cr => cr.implementationRisks), <HtmlEditorLine ctx={ctx.subCtx(cr => cr.implementationRisks)} onBlur={p.forceUpdate}
              initiallyFocused={ctx.subCtx(cr => cr.implementationRisks).niceName() == p.clickedItem}
              small
              toolbarButtons={() => <div />}
              spellCheck
            />, p.connections, p.typeHelp), ctx.subCtx(cr => cr.implementationRisks).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(cr => cr.implementationRisks), p.setClickedItem, { minHeight: 52 })}
            {p.editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(cr => cr.nonImplementationRisks), <HtmlEditorLine ctx={ctx.subCtx(cr => cr.nonImplementationRisks)} onBlur={p.forceUpdate}
              initiallyFocused={ctx.subCtx(cr => cr.nonImplementationRisks).niceName() == p.clickedItem}
              small
              toolbarButtons={() => <div />}
              spellCheck
            />, p.connections, p.typeHelp), ctx.subCtx(cr => cr.nonImplementationRisks).niceName() == p.clickedItem) : renderBorderedHtml(ctx.subCtx(cr => cr.nonImplementationRisks), p.setClickedItem, { minHeight: 52 })}
          </td>
        </>);
      }}
    />
  );
}

