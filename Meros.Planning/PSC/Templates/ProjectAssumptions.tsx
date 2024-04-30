import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine, CheckboxLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCMessage, ProjectGoalEntity, ProjectAssumptionEntity, ProjectAssumptionOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { CollaboratedUsers, PSCClient } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { DomUtils } from '../../../../Framework/Signum/React/Globals'

export default function ProjectAssumptions(p: { project: Lite<ProjectEntity> }) {
  const forceUpdate = useForceUpdate();

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectAssumptionEntity.typeName}${projectId}`;

  var hasWriteAccess = React.useMemo(() => ProjectAssumptionEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectAssumptionEntity[]) => Finder.fetchEntities({
    queryName: ProjectAssumptionEntity,
    filterOptions: [{ token: ProjectAssumptionEntity.token(p => p.entity.project), value: p.project }],
    orderOptions: [{ token: ProjectAssumptionEntity.token(p => p.entity.number), orderType: 'Ascending' }]
  }).then(list => {
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.title = oldItem.title;
        newItem.description = oldItem.description;
        newItem.validatedBy = oldItem.validatedBy;
        newItem.deadline = oldItem.deadline;
        newItem.validationStatus = oldItem.validationStatus;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.isRisk = oldItem.isRisk;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && prevNewNode.saving != 'saved' ? prevNewNode: ProjectAssumptionEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newNode);
    return list;
  }), [p.project], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectAssumptionEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: Entity) {
    if (!hasWriteAccess)
      return;

    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProjectAssumptionEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectAssumptionOperation.Save).then(g => {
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
        <div className="col-sm-8 d-flex">
          <CollaboratedUsers connections={connections} />
        </div>
      </div>
      <div className="w-100 border" style={{ maxHeight: (window.visualViewport?.height ?? 600) - 220, overflow: 'auto', display: 'inline-block' }}>
      <table className="table" >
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
  node: ProjectAssumptionEntity,
  onRefresh: () => void,
  onFocus: (n: ProjectAssumptionEntity) => void,
  onSaveAndRemoveLock: (n: ProjectAssumptionEntity) => void,
  connections: PSCClient.PSCConnection[],
  typeHelp: TypeHelpEntity | null | undefined,
}) {
  var node = p.node;
  const user = toLite(AppContext.currentUser! as UserEntity);
  const [clickedItem, setClickedItem] = React.useState<string | null>(null);
  const [focusing, setFocusing] = React.useState(false);
  const forceUpdate = useForceUpdate();
  var editMode = p.hasWriteAccess && (isLockedByUser(node) || focusing || node.isNew);

  function isReadOnly(entity: Entity) {
    return !entity.isNew && p.connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && !is(c.user, user)) ? true : undefined;
  }

  function isLockedByUser(entity: Entity) {
    return !entity.isNew && p.connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && is(c.user, user)) ? true : undefined;
  }

  function FocusableItem(child: React.ReactElement, ctx: TypeContext<any | null>) {
    if (clickedItem == ctx.niceName())
      return <AutoFocus >{child}</AutoFocus>
    return child;
  }

  function BorderedText(ctx: TypeContext<any | null>, text?: string, extraStyle?: React.CSSProperties) {

    return <div className='form-group form-group-sm' onClick={e => setClickedItem(ctx.niceName())}>
      <label className="label-sm">{ctx.niceName()}</label>
      <div className='form-control form-control-sm' style={{ backgroundColor: ctx.readOnly ? '#e9ecef' : undefined, whiteSpace: 'pre-wrap', ...extraStyle }}>
        {text ?? ctx.value}
      </div>
    </div>
  }

  function ControlWithHelp(ctx: TypeContext<any>, child: React.ReactNode) {
    return <div className='form-group form-group-sm'>
      <label className="label-sm">{ctx.niceName()}</label> {isLockedByUser(node) && p.typeHelp && <HelpIcon ctx={ctx} typeHelp={p.typeHelp}></HelpIcon>}
      {child}
      {errorMsg(node, ctx.memberInfo())}
    </div>
  }

  function errorMsg(node: Entity, mi: MemberInfo) {
    var ms = node.error;
    var field = mi.name.toLowerCase();
    var errMsg = ms && ms[field] && ms[field].length > 0 ? ms[field] : undefined;
    if (!errMsg)
      return null;
    return <span className='text-danger' style={{ fontSize: 14 }}>{errMsg}</span>
  }

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node)) ? true : undefined });
  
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
              Operations.API.deleteEntity(ctx.value, ProjectAssumptionOperation.Delete).then(() => {
                Operations.notifySuccess();
                p.onRefresh();
              });
            }
          });
        }}><FontAwesomeIcon icon="xmark-circle" color='gray' /></a>}
        {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}
      </td>
      <td style={{ width: '4%', padding: '2px' }}>
        {BorderedText(ctx.subCtx(c => c.number))}
        {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
      </td>
      <td style={{ width: '30%', padding: '2px' }}>
        {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />), ctx.subCtx(g => g.title)) : BorderedText(ctx.subCtx(g => g.title), undefined, { minHeight: 50 })}
      </td>
      <td style={{ width: '30%', padding: '2px' }}>
        {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.description), <TextAreaLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} />), ctx.subCtx(g => g.description)) : BorderedText(ctx.subCtx(g => g.description), undefined, { minHeight: 50 })}
      </td>
      <td style={{ width: '10%', padding: '2px' }}>
        {ControlWithHelp(ctx.subCtx(g => g.validatedBy), <ProjectMemberLine ctx={ctx.subCtx(g => g.validatedBy)} project={node.project} onChange={forceUpdate} />)}
        {ControlWithHelp(ctx.subCtx(g => g.deadline), <AutoLine ctx={ctx.subCtx(g => g.deadline)} onChange={forceUpdate} />)}
        {ControlWithHelp(ctx.subCtx(g => g.validationStatus), <AutoLine ctx={ctx.subCtx(g => g.validationStatus)} onChange={forceUpdate} />)}
        {ControlWithHelp(ctx.subCtx(g => g.isRisk), <CheckboxLine ctx={ctx.subCtx(g => g.isRisk)} onChange={forceUpdate} inlineCheckbox='block' label='' />)}
      </td>
      <td style={{ width: '22%', padding: '2px' }}>
        {editMode ? FocusableItem(ControlWithHelp(ctx.subCtx(g => g.otherInformation), <TextAreaLine ctx={ctx.subCtx(g => g.otherInformation)} onChange={forceUpdate} />), ctx.subCtx(g => g.otherInformation)) : BorderedText(ctx.subCtx(g => g.otherInformation), undefined, { minHeight: 50 })}
      </td>
    </tr>
  );
}
