import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { PSCMessage, ServiceTemplateEntity, ServiceTemplateOperation, ServiceEstimationModel, ProjectServiceMessage } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, isReadOnly, BorderedText, FocusableItem, ControlWithHelp, BorderedHtml, createRGB, handleDelete } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { DateTime } from 'luxon'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils } from '../../../../Framework/Signum/React/Globals'
import { HelpClient } from '../../../../Framework/Extensions/Signum.Help/HelpClient'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { HelpIcon } from '../../../../Framework/Extensions/Signum.Help/HelpWidget'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { Color } from '../../../../Framework/Signum/React/Basics/Color'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { PSCColumnRenderer } from './PSCEditor'

export function ServiceTemplates(p: { innerRef: React.Ref<IHasChanges> }) {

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
    return JavascriptMessage.loading.niceToString();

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
      renderColumns={p => {
        var ctx = p.ctx;
        var node = p.node;
        const hasChild = p.parentProps.nodes.some(n => is(n.parent, node));
        return (
          <>

            <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }}  >
              {p.editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={p.forceUpdate} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == p.clickedItem) : BorderedText(ctx.subCtx(g => g.title), p.setClickedItem, undefined, { minHeight: 50 })}
            </td>
            <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {ControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)}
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
              {ControlWithHelp(node, ctx.subCtx(g => g.estimation), <AutoLine ctx={ctx.subCtx(g => g.estimation)} onChange={p.forceUpdate}
                readOnly={hasChild ? true : undefined}
                extraButtons={() => p.parentProps.hasWriteAccess && !hasChild && < button onClick={async e => {
                  e.preventDefault();
                  var model = ServiceEstimationModel.New();
                  Navigator.view(model).then(m => {
                    if (!m)
                      return;
                    node.estimation = m.totalValue;
                    node.modified = true;
                  });
                }} className="sf-line-button input-group-text" >
                  <FontAwesomeIcon icon="ellipsis" />
                </button>}

              />, p.connections, p.typeHelp)}
            </td>
            <td style={{ width: '30%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.description).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == p.clickedItem) : BorderedHtml(ctx.subCtx(g => g.description), p.setClickedItem, { minHeight: 50 })}
            </td>
            <td style={{ width: '22%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
              {p.editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.otherInformation), <HtmlEditorLine ctx={ctx.subCtx(g => g.otherInformation)} onBlur={p.forceUpdate}
                initiallyFocused={ctx.subCtx(g => g.otherInformation).niceName() == p.clickedItem}
                small
                toolbarButtons={() => <div />}
                spellCheck
              />, p.connections, p.typeHelp), ctx.subCtx(g => g.otherInformation).niceName() == p.clickedItem) : BorderedHtml(ctx.subCtx(g => g.otherInformation), p.setClickedItem, { minHeight: 50 })}
            </td>
          </>
        );
      }}
    />
  );
}


