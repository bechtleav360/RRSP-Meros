import * as React from 'react'
import { TypeContext, AutoLine, TextAreaLine, CheckboxLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectConstraintEntity, ProjectConstraintOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, isReadOnly, renderBorderedText, renderFocusableItem, renderControlWithHelp, renderBorderedHtml } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { HelpIcon } from '../../../../Framework/Extensions/Signum.Help/HelpWidget'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils } from '../../../../Framework/Signum/React/Globals'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'

export default function ProjectConstrains(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  const forceUpdate = useForceUpdate();

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectConstraintEntity.typeName}${projectId}`;
  var hasWriteAccess = React.useMemo(() => ProjectConstraintEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectConstraintEntity[]) => Finder.fetchEntities({
    queryName: ProjectConstraintEntity,
    filterOptions: [{ token: ProjectConstraintEntity.token(p => p.entity.project), value: p.project }],
    orderOptions: [{ token: ProjectConstraintEntity.token(p => p.entity.number), orderType: 'Ascending' }]
  }).then(list => {
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.title = oldItem.title;
        newItem.description = oldItem.description;
        newItem.owner = oldItem.owner;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.isEvent = oldItem.isEvent;
        newItem.eventDate = oldItem.eventDate;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && prevNewNode.saving != 'saved' ? prevNewNode : ProjectConstraintEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newNode);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectConstraintEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  function handleFocus(node: Entity) {
    if (!hasWriteAccess)
      return;

    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProjectConstraintEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectConstraintOperation.Save).then(g => {
        node.saving = "saved"
        forceUpdate();
        if (lite.id)
          conn?.send("RemoveLock", hubKey, lite);
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    } else {
      conn?.send("RemoveLock", hubKey, lite);
    }
  }

  return (
    <div>
      <div className="row mb-1">
        <div className="col-sm-4 d-flex">
        </div>
        <div className="col-sm-8">
          <CollaboratedUsers connections={connections} />
        </div>
      </div>
      <div className='w-100 border' style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', display: 'inline-block' }}>
        <table className="table " >
          <tbody>
            {nodes?.map(g => <NodeWithChildren key={g.id ?? g.temporalId}
              hasWriteAccess={hasWriteAccess}
              node={g}
              onRefresh={reloadNodes}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={e => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              typeHelp={typeHelp}
            />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodeWithChildren(p: {
  hasWriteAccess: boolean,
  node: ProjectConstraintEntity,
  onRefresh: () => void,
  onFocus: (n: ProjectConstraintEntity) => void,
  onSaveAndRemoveLock: (n: ProjectConstraintEntity) => void,
  connections: PSCClient.PSCConnection[],
  typeHelp: TypeHelpEntity | null | undefined,
}) {

  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [focusing, setFocusing] = React.useState(false);

  const [clickedItem, setClickedItem] = React.useState<string | null>(null);
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || focusing || node.isNew);

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });

  return (
    <tr key={node.id} className='form-control-sm'

      onBlur={e => {
        if (e.relatedTarget == null || DomUtils.closest(e.target, "tr") != DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
          setFocusing(false);
          p.onSaveAndRemoveLock(ctx.value);
        }
      }}

      onClick={e => {
        if (!ctx.readOnly)
          setFocusing(true);
      }}

      onFocus={e => {
        var tr = DomUtils.closest(e.target, "tr")!;

        if (e.relatedTarget == null || tr != DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
          setFocusing(true);
          p.onFocus(ctx.value);
        }
      }}
      style={!node.isNew && node.modified ? { borderColor: ctx.value.error ? 'red' : 'orange', borderWidth: '2px' } : {}}>
      <td style={{ width: '4%' }}>
        {!node.isNew && <a className='me-3' href="#" style={{ visibility: ctx.readOnly ? 'hidden' : undefined }} onClick={e => {
          e.preventDefault();

          MessageModal.show({
            title: OperationMessage.Confirm.niceToString(),
            message: PSCMessage.PleaseConfirmYouWantToDeleteNode0WithAllSubNodes.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(ctx.value)}</strong>),
            buttons: "yes_no",
            icon: "warning",
            style: "warning",
          }).then(result => {
            if (result == 'yes') {
              Operations.API.deleteEntity(ctx.value, ProjectConstraintOperation.Delete).then(() => {
                Operations.notifySuccess();
                p.onRefresh();
              });
            }
          });
        }}><FontAwesomeIcon icon="xmark-circle" color='gray' /></a>}
        {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}
      </td>
      <td style={{ width: '4%', padding: '2px' }}>
        {renderBorderedText(ctx.subCtx(c => c.number))}
        {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
      </td>
      <td style={{ width: '30%', padding: '2px' }}>
        {editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate}
          valueHtmlAttributes={{ style: { minHeight: 140 } }} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == clickedItem) :
          renderBorderedText(ctx.subCtx(g => g.title), setClickedItem, undefined, { minHeight: 140 })}
      </td>
      <td style={{ width: '30%', padding: '2px' }}>
        {editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={forceUpdate}
          initiallyFocused={ctx.subCtx(g => g.description).niceName() == clickedItem}
          small
          toolbarButtons={() => <div />}
          spellCheck
          htmlAttributes={{ style: { minHeight: 140 } }}
        />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.description), setClickedItem, { minHeight: 140 })}
      </td>
      <td style={{ width: '10%', padding: '2px' }}>
        {renderControlWithHelp(node, ctx.subCtx(g => g.owner), <ProjectMemberLine ctx={ctx.subCtx(g => g.owner)} project={node.project} onChange={forceUpdate} />, p.connections, p.typeHelp)}
        {renderControlWithHelp(node, ctx.subCtx(g => g.eventDate), <AutoLine ctx={ctx.subCtx(g => g.eventDate)} mandatory={ctx.value.isEvent} onChange={forceUpdate} />, p.connections, p.typeHelp)}
        {renderControlWithHelp(node, ctx.subCtx(g => g.isEvent), <CheckboxLine ctx={ctx.subCtx(g => g.isEvent)} readOnly={ctx.value.eventDate == null ? true : undefined} onChange={forceUpdate} inlineCheckbox='block' label='' />, p.connections, p.typeHelp)}
      </td>
      <td style={{ width: '26%', padding: '2px' }}>
        {editMode ? renderFocusableItem(renderControlWithHelp(node, ctx.subCtx(g => g.otherInformation), <HtmlEditorLine ctx={ctx.subCtx(g => g.otherInformation)} onBlur={forceUpdate}
          initiallyFocused={ctx.subCtx(g => g.otherInformation).niceName() == clickedItem}
          small
          toolbarButtons={() => <div />}
          spellCheck
          htmlAttributes={{ style: { minHeight: 140 } }}
        />, p.connections, p.typeHelp), ctx.subCtx(g => g.otherInformation).niceName() == clickedItem) : renderBorderedHtml(ctx.subCtx(g => g.otherInformation), setClickedItem, { minHeight: 140 })}
      </td>
    </tr>
  );
}
