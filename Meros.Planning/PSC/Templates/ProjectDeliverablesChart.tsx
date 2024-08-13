import * as React from 'react'
import { useAPI, useAPIWithReload, useForceUpdate, useSize } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { ProjectDeliverableEntity, ProjectDeliverableOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo, getOperationInfo } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { CollaboratedUsers, isLockedByUser, renderBorderedText, renderFocusableItem, renderBorderedHtml, createRGB, PSCClient, errorMsg, handleDelete, isReadOnly, renderControlWithHelp } from '../PSCClient'
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { HelpIcon } from '../../../../Framework/Extensions/Signum.Help/HelpWidget'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils } from '../../../../Framework/Signum/React/Globals'
import { IHasChanges, TypeContext } from '../../../../Framework/Signum/React/TypeContext'
import { FileMessage } from '../../../../Framework/Extensions/Signum.Files/Signum.Files'
import { downloadSVG } from '../../../Meros.Project/ProjectClient'
import { DeliverablesTree } from './ProjectDeliverableTree'
import { AutoLine, CheckboxLine, EntityLine, TextAreaLine } from "@framework/Lines"
import { TypeHelpEntity } from '@extensions/Signum.Help/Signum.Help'
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine'

export default function ProjectDeliverablesChart(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  const forceUpdate = useForceUpdate();
  const svgRef = React.useRef<SVGSVGElement>(null);

  const user = toLite(AppContext.currentUser! as UserEntity);

  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectDeliverableEntity.typeName}${projectId}`;
  var hasWriteAccess = React.useMemo(() => ProjectDeliverableEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  const { size, setContainer, element: div } = useSize(100, 200, true);

  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });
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

  const [selectedItem, setSelectedItem] = React.useState<ProjectDeliverableEntity | undefined>(undefined);

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectDeliverableEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  function handleFocus(node: ProjectDeliverableEntity) {
    if (!hasWriteAccess)
      return;

    var oldSelected = toLite(selectedItem);
    setSelectedItem(node);

    if (!isReadOnly(node, connections!)) {
      conn?.send("AddLock", hubKey, toLite(node));
    }

    if (connections?.filter(c => is(c.user, user) && c.locked.some(l => is(l, oldSelected)))) {
      conn?.send("RemoveLock", hubKey, oldSelected);
    }
  }

  function handleSave(node: ProjectDeliverableEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectDeliverableOperation.Save).then(g => {
        node.saving = "saved"
        forceUpdate();
        if (lite.id) {
          setSelectedItem(undefined);
          conn?.send("RemoveLock", hubKey, lite);
        }
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    } else {
      setSelectedItem(undefined);
      conn?.send("RemoveLock", hubKey, lite);
    }
  }

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <CollaboratedUsers connections={connections} />
        </div>
        <div className="col-sm-6 text-end">
          <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
            if (!svgRef.current)
              return;

            downloadSVG(svgRef.current, `${getToString(p.project)} ${ProjectDeliverableEntity.nicePluralName()}`);
          }}>
            <FontAwesomeIcon icon="download" className="me-1" title={FileMessage.DownloadFile.niceToString()} />{FileMessage.DownloadFile.niceToString()}
          </button>
        </div>
      </div>

      <div className="row mt-1">
        <div className="col-2" >
          <div className="me-1 p-2 h-100" style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', border: "1px solid gray" }}>
            <h5>{ProjectDeliverableEntity.niceName()}</h5>
            {selectedItem && <NodeDetail
              hasWriteAccess={hasWriteAccess}
              entity={nodes.single(s => is(s, selectedItem))}
              onSave={e => handleSave(e)}
              onDelete={() => {
                setSelectedItem(undefined);
                reloadNodes();
              }}
              connections={connections ?? []}
              nodes={nodes}
              typeHelp={typeHelp}
            />}
          </div>
        </div>
        <div className="col-10" style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', border: "1px solid gray" }} ref={setContainer} >
          {nodes && div && <DeliverablesTree
            onReload={reloadNodes}
            nodes={nodes.filter(n => !n.isNew)}
            project={p.project}
            selected={selectedItem}
            onSelected={e => setSelectedItem(e)}
            div={div}
            connections={connections ?? []}
            onFocus={e => handleFocus(e)}
            onSaveAndRemoveLock={(e) => handleSave(e)}
            svgRef={svgRef}
          />}
        </div>
      </div>
    </div>
  );
}

function NodeDetail(p: {
  hasWriteAccess: boolean;
  entity: ProjectDeliverableEntity;
  onSave: (e: ProjectDeliverableEntity) => void;
  onDelete: () => void;
  connections: PSCClient.PSCConnection[];
  nodes: ProjectDeliverableEntity[];
  typeHelp?: TypeHelpEntity;

}): React.JSX.Element {
  var ctx = TypeContext.root(p.entity).subCtx({ formGroupStyle: 'Basic', readOnly: !p.hasWriteAccess || (!p.entity.isNew && isReadOnly(p.entity, p.connections)) ? true : undefined });

  return (
    <div>
      {!ctx.readOnly && <div>
        <a className='btn btn-sm btn-primary my-4' onClick={e => {
          e.preventDefault();
          p.onSave(p.entity);
        } }><FontAwesomeIcon icon="floppy-disk" className='me-2' />{getOperationInfo(ProjectDeliverableOperation.Save, ProjectDeliverableEntity).niceName}</a>
        <a className='btn btn-sm btn-danger ms-2' onClick={e => handleDelete(e, p.entity, ProjectDeliverableOperation.Delete.key, p.onDelete, p.connections, p.nodes)}><FontAwesomeIcon icon="trash-can" className='me-2' />{getOperationInfo(ProjectDeliverableOperation.Delete, ProjectDeliverableEntity).niceName}</a>
      </div>}

      <AutoLine ctx={ctx.subCtx(n => n.routeId)} readOnly />
      <TextAreaLine ctx={ctx.subCtx(n => n.title)} helpText={errorMsg(p.entity, ctx.memberInfo(n => n.title))} />
      <EntityLine ctx={ctx.subCtx(n => n.parent)}
        itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
        findOptions={{
          queryName: ProjectDeliverableEntity,
          orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
          filterOptions: [
            { token: ProjectDeliverableEntity.token(n => n.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
            { token: ProjectDeliverableEntity.token(n => n.project), value: p.entity.project, frozen: true },
            { token: ProjectDeliverableEntity.token(n => n.routeId), operation: 'NotStartsWith', value: p.entity.routeId, frozen: true },
          ]
        }} helpText={errorMsg(p.entity, ctx.memberInfo(n => n.parent))} />
      <ProjectMemberLine ctx={ctx.subCtx(n => n.owner)} project={p.entity.project} helpText={errorMsg(p.entity, ctx.memberInfo(n => n.owner))} />
      <CheckboxLine ctx={ctx.subCtx(n => n.oneTimeOnly)} inlineCheckbox />
      {renderControlWithHelp(p.entity, ctx.subCtx(n => n.description), <HtmlEditorLine ctx={ctx.subCtx(n => n.description)}
        readOnly={ctx.readOnly ? true : undefined}
        small
        toolbarButtons={() => <div />}
        spellCheck />, p.connections, p.typeHelp)}
      {renderControlWithHelp(p.entity, ctx.subCtx(n => n.otherInformation), <HtmlEditorLine ctx={ctx.subCtx(n => n.otherInformation)}
        readOnly={ctx.readOnly ? true : undefined}
        small
        toolbarButtons={() => <div />}
        spellCheck />, p.connections, p.typeHelp)}
    </div>
  );
}


