import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityStrip, EntityCombo, FindOptionsAutocompleteConfig, AutocompleteConfig, TextAreaLine, TextBoxLine, EnumLine, CheckboxLine, NumberLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, newMListElement, toLite, toLiteFat } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { EstimationSizeEntity, PSCImportModel, PSCMessage, ProjectGoalEntity, ProjectRequirementEntity, ProjectRequirementOperation, RequirementFilterModel, RequirementMessage } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, isReadOnly, BorderedText, ControlWithHelp, FocusableItem, BorderedHtml, createRGB } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { EntityLink } from '../../../../Framework/Signum/React/Search'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils } from '../../../../Framework/Signum/React/Globals'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { Color } from '../../../../Framework/Signum/React/Basics/Color'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'


export default function ProjectRequirements(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }) {

  const forceUpdate = useForceUpdate();

  const [expandedLevel, setExpandedLevel] = React.useState(1);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectRequirementEntity.typeName}${projectId}`;
  var hasWriteAccess = React.useMemo(() => ProjectRequirementEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const estimationSizes = Finder.useFetchAllLite(EstimationSizeEntity, []);

  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectRequirementEntity[]) => Finder.fetchEntities({
    queryName: ProjectRequirementEntity,
    filterOptions: [
      { token: ProjectRequirementEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.inOut = oldItem.inOut;
        newItem.origin = oldItem.origin;
        newItem.isFunctional = oldItem.isFunctional;
        newItem.title = oldItem.title;
        newItem.targetGoals = [...oldItem.targetGoals];
        newItem.parent = oldItem.parent;
        newItem.estimation = oldItem.estimation;
        newItem.order = oldItem.order;
        newItem.description = oldItem.description;
        newItem.testCase = oldItem.testCase;
        newItem.ideal = oldItem.ideal;
        newItem.goal = oldItem.goal;
        newItem.minimum = oldItem.minimum;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && prevNewNode.saving != 'saved' ? prevNewNode : ProjectRequirementEntity.New({ project: p.project, inOut: 'IN', origin: 'Internal', isFunctional: true });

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

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectRequirementEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined || estimationSizes === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: Entity) {
    if (!hasWriteAccess)
      return;

    if (!node.isNew)
      conn?.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProjectRequirementEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectRequirementOperation.Save).then(g => {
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
      <div className="row mb-2">
        <div className="col-sm-4 d-flex">
          <button className="btn btn-sm btn-outline-secondary me-3" onClick={e => {
            e.preventDefault();
            setExpandedLevel(a => a + 1);
          }}>{PSCMessage.ExpandLevel0.niceToString(expandedLevel)}</button>
          <button className="btn btn-sm btn-outline-secondary me-3" disabled={expandedLevel == 1} onClick={e => {
            e.preventDefault();
            setExpandedLevel(a => a - 1);
          }}>{PSCMessage.CollapseLevel0.niceToString(expandedLevel)}</button>
        </div>
        <div className="col-sm-4 d-flex">
          <CollaboratedUsers connections={connections} />
        </div>
        <div className="col-sm-4 d-flex justify-content-end">
          <button className="btn btn-sm btn-outline-secondary me-3" onClick={e => {
            e.preventDefault();
            MessageModal.show({
              title: RequirementMessage.Summary.niceToString(),
              message: <RequirementSummary project={p.project} />,
              buttons: 'ok'
            }).then();
          }}><FontAwesomeIcon icon="list" className="me-1" />{RequirementMessage.Summary.niceToString()}</button>

          <button className="btn btn-sm btn-outline-secondary me-3" onClick={e => { e.preventDefault(); PSCClient.API.downloadExcelTemplate(); }}><FontAwesomeIcon icon="file-download" className="me-1" />{PSCMessage.DownloadTemplate.niceToString()}</button>

          {hasWriteAccess && <button className='btn btn-sm btn-outline-secondary ' onClick={async e => {
            e.preventDefault();
            var model = await Navigator.view(PSCImportModel.New({ project: p.project }));

            if (!model)
              return;

            var res = await PSCClient.API.importPSCFromExcel(model);
            await MessageModal.show({
              title: "Import result",
              message: <div className='p-2'>
                {res.importedCount > 0 && <div className='alert alert-success'>{PSCMessage._0RowsAreImported.niceToString(res.importedCount)}</div>}
                {res.alreadyExistsCount > 0 && <div className='alert alert-warning'> {PSCMessage._0RowsAlreadyExistAndAreNotImported.niceToString(res.alreadyExistsCount)}</div>}
                {res.errorCount > 0 && <div className='alert alert-danger'> {PSCMessage._0RowsHaveErrorAndAreNotImported.niceToString(res.errorCount)}</div>}
                {res.errors.length > 0 && <div className='text-danger'><h5>Errors</h5><ul> {res.errors.map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
              </div>,
              buttons: 'ok'
            })
            if (res.importedCount > 0)
              reloadNodes();
          }}>{PSCMessage.ImportFromExcel.niceToString()}</button>}
        </div>
      </div>
      <div className='border' style={{ maxHeight: (window.visualViewport?.height ?? 600) - 220, overflow: 'auto', display: 'inline-block' }}>
        <table className="table">
          <tbody>
            {nodes?.filter(n => n.parent == null || n.isNew).map(n => <NodeWithChildren key={n.id ?? n.temporalId}
              hasWriteAccess={hasWriteAccess}
              node={n}
              level={1}
              expandedLevel={expandedLevel}
              onRefresh={reloadNodes}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={(e) => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              estimationSizes={estimationSizes}
              nodes={nodes}
              typeHelp={typeHelp}
            />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodeWithChildren(p: {
  hasWriteAccess: boolean,
  node: ProjectRequirementEntity,
  level: number,
  expandedLevel: number,
  onRefresh: () => void,
  onFocus: (n: ProjectRequirementEntity) => void,
  onSaveAndRemoveLock: (n: ProjectRequirementEntity) => void,
  connections: PSCClient.PSCConnection[],
  estimationSizes: Lite<EstimationSizeEntity>[],
  nodes: ProjectRequirementEntity[],
  typeHelp?: TypeHelpEntity
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const [focusing, setFocusing] = React.useState(false);

  const [clickedItem, setClickedItem] = React.useState<string | null>(null);
  const children = p.nodes.filter(n => is(n.parent, node));
  const hasChild = children.length > 0;
  var editMode = p.hasWriteAccess && (isLockedByUser(node, p.connections) || focusing || node.isNew);

  var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(node, node.isNew))));
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.hasWriteAccess || (!p.node.isNew && isReadOnly(node, p.connections)) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

  var levelColor = createRGB(p.level, 112);

  return (
    <>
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
        <td style={{ width: '4%', backgroundColor: levelColor }}>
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
                Operations.API.deleteEntity(ctx.value, ProjectRequirementOperation.Delete).then(() => {
                  Operations.notifySuccess();
                  p.onRefresh();
                });
              }
            });
          }}><FontAwesomeIcon icon="xmark-circle" color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {!node.isNew && <a href="#" style={{ visibility: !hasChild ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} color={Color.parse(levelColor).opositePole().toString()} /></a>}
          {ctx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' />}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {BorderedText(ctx.subCtx(c => c.routeId))}
          {!node.isNew && isLockedByUser(node, p.connections) && <div className='d-flex flex-column my-1'>
            <button className='btn btn-sm btn-outline-secondary mb-1' title={PSCMessage.AddChild.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var child = ProjectRequirementEntity.New({ project: node.project, parent: toLite(node), title: PSCMessage.ChildOf0.niceToString(node.routeId), inOut: 'IN', origin: 'Internal', isFunctional: true });
              Operations.API.executeEntity(child, ProjectRequirementOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddChild.niceToString()}</button>
            <button className='btn btn-sm btn-outline-secondary' title={PSCMessage.AddSibling.niceToString()} onClick={e => {
              e.preventDefault();
              p.onSaveAndRemoveLock(node);
              var sibling = ProjectRequirementEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId), inOut: 'IN', origin: 'Internal', isFunctional: true });
              Operations.API.executeEntity(sibling, ProjectRequirementOperation.Save).then(g => p.onRefresh());
            }}><FontAwesomeIcon icon={"plus"} className='me-1' />{PSCMessage.AddSibling.niceToString()}</button>
          </div>}
          {focusedUsers.length > 0 && <div className='d-flex'> {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>}
        </td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(node, ctx.subCtx(g => g.inOut), <AutoLine ctx={ctx.subCtx(g => g.inOut)} onChange={forceUpdate} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.origin), <AutoLine ctx={ctx.subCtx(g => g.origin)} onChange={forceUpdate} />, p.connections, p.typeHelp)}
          {ControlWithHelp(node, ctx.subCtx(g => g.isFunctional), <CheckboxLine ctx={ctx.subCtx(g => g.isFunctional)} onChange={forceUpdate} inlineCheckbox='block' label={''} />, p.connections, p.typeHelp)}
        </td>
        <td style={{ width: '21%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.title), <TextAreaLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} />, p.connections, p.typeHelp), ctx.subCtx(g => g.title).niceName() == clickedItem) : BorderedText(ctx.subCtx(g => g.title), setClickedItem, undefined, { minHeight: 50 })}</td>
        <td style={{ width: '7%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          <div>
            {ControlWithHelp(node, ctx.subCtx(g => g.parent), <EntityLine ctx={ctx.subCtx(g => g.parent)} view={false}
              itemHtmlAttributes={{ style: { maxWidth: 130, whiteSpace: 'nowrap', overflow: 'clip' } }}
              findOptions={{
                queryName: ProjectRequirementEntity,
                orderOptions: [{ token: ProjectRequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
                filterOptions: [
                  { token: ProjectRequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                  { token: ProjectRequirementEntity.token(g => g.project), value: node.project, frozen: true },
                  { token: ProjectRequirementEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
                ],
                includeDefaultFilters: false
              }} onChange={forceUpdate} />, p.connections, p.typeHelp)}
            {ControlWithHelp(node, ctx.subCtx(g => g.estimation), <EntityCombo ctx={ctx.subCtx(g => g.estimation)} onChange={forceUpdate} data={p.estimationSizes} />, p.connections, p.typeHelp)}
            {ControlWithHelp(node, ctx.subCtx(g => g.order), <AutoLine ctx={ctx.subCtx(g => g.order)} onChange={forceUpdate} />, p.connections, p.typeHelp)}
          </div>
        </td>
        <td style={{ width: '10%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {ControlWithHelp(node, ctx.subCtx(g => g.targetGoals), <EntityStrip ctx={ctx.subCtx(g => g.targetGoals)}
            onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 157, whiteSpace: 'nowrap', overflow: 'clip' } })}
            findOptions={{
              queryName: ProjectGoalEntity,
              orderOptions: [{ token: ProjectGoalEntity.token(g => g.routeId), orderType: 'Ascending' }],
              filterOptions: [{ token: ProjectGoalEntity.token(g => g.project), value: node.project, frozen: true }]
            }} onChange={forceUpdate} />, p.connections, p.typeHelp)}
        </td>
        <td style={{ width: '20%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.description), <HtmlEditorLine ctx={ctx.subCtx(g => g.description)} onBlur={forceUpdate}
            initiallyFocused={ctx.subCtx(g => g.description).niceName() == clickedItem}
            small
            toolbarButtons={() => <div />}
            spellCheck
          />, p.connections, p.typeHelp), ctx.subCtx(g => g.description).niceName() == clickedItem) : BorderedHtml(ctx.subCtx(g => g.description), setClickedItem, { minHeight: 50 })}
        </td>
        <td style={{ width: '18%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          {editMode ? FocusableItem(ControlWithHelp(node, ctx.subCtx(g => g.testCase), <HtmlEditorLine ctx={ctx.subCtx(g => g.testCase)} onBlur={forceUpdate}
            initiallyFocused={ctx.subCtx(g => g.testCase).niceName() == clickedItem}
            small
            toolbarButtons={() => <div />}
            spellCheck
          />, p.connections, p.typeHelp), ctx.subCtx(g => g.testCase).niceName() == clickedItem) : BorderedHtml(ctx.subCtx(g => g.testCase), setClickedItem, { minHeight: 50 })}
        </td>
        <td style={{ width: '6%', padding: '2px', backgroundColor: ctx.readOnly ? 'lightgray' : undefined }} >
          <div>
            {ControlWithHelp(node, ctx.subCtx(g => g.minimum), <AutoLine ctx={ctx.subCtx(g => g.minimum)} onChange={forceUpdate} />, p.connections, p.typeHelp)}
            {ControlWithHelp(node, ctx.subCtx(g => g.goal), <AutoLine ctx={ctx.subCtx(g => g.goal)} onChange={forceUpdate} />, p.connections, p.typeHelp)}
            {ControlWithHelp(node, ctx.subCtx(g => g.ideal), <AutoLine ctx={ctx.subCtx(g => g.ideal)} onChange={forceUpdate} />, p.connections, p.typeHelp)}
          </div>
        </td>
      </tr>
      {hasChild && isExpanded && children.map(n => <NodeWithChildren key={n.id}
        hasWriteAccess={p.hasWriteAccess}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        onSaveAndRemoveLock={p.onSaveAndRemoveLock}
        onRefresh={p.onRefresh}
        onFocus={e => p.onFocus(e)}
        connections={p.connections}
        estimationSizes={p.estimationSizes}
        nodes={p.nodes}
        typeHelp={p.typeHelp}
      />)}
    </>
  );
}

function RequirementSummary(p: { project: Lite<ProjectEntity> }) {
  const forceUpdate = useForceUpdate();
  const model = React.useMemo(() => RequirementFilterModel.New(), []);
  const planRef = React.useRef<HTMLInputElement | null>(null);
  const riskRef = React.useRef<HTMLInputElement | null>(null);
  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'LabelColumns' });

  var result = useAPI(() => Finder.getResultTableTyped({
    queryName: ProjectRequirementEntity,
    filterOptions: [
      { token: ProjectRequirementEntity.token(pr => pr.entity.project), value: p.project },
      model.scope ? { token: ProjectRequirementEntity.token(pr => pr.entity.inOut), value: model.scope } : undefined
    ],
    groupResults: true,
  }, {
    minimum: ProjectRequirementEntity.token(pr => pr.entity.estimation?.min).sum(),
    maximum: ProjectRequirementEntity.token(pr => pr.entity.estimation?.max).sum(),
  }), [model.scope], { avoidReset: true });

  if (result === undefined)
    return JavascriptMessage.loading.niceToString();

  var planValue = Math.round((result.first().maximum ?? 0) * (planRef.current ? Number(planRef.current.value) : 50) / 100);

  return (<div>
    <AutoLine ctx={ctx.subCtx(m => m.scope)} onChange={forceUpdate} />
    <table className="table table-bordered my-2">
      <tbody>
        <tr>
          <th className="table-secondary" style={{ width: '40%' }}>{RequirementMessage.Minimum.niceToString()}</th>
          <td className="table-light" ><strong>{result.first().minimum ?? 0}</strong></td>
        </tr>
        <tr>
          <th className="table-secondary" style={{ width: '40%' }}>{RequirementMessage.Maximum.niceToString()}</th>
          <td className="table-light" ><strong>{result.first().maximum ?? 0}</strong></td>
        </tr>
        <tr>
          <th className="table-secondary" style={{ width: '40%' }}>{RequirementMessage.PlanValue.niceToString()}</th>
          <td className="table-light" ><input className='' style={{ maxWidth: 40, border: 0 }} ref={planRef} type='number' defaultValue={50} onChange={forceUpdate} />% = <strong>{planValue}</strong></td>
        </tr>
        <tr>
          <th className="table-secondary" style={{ width: '40%' }}>{RequirementMessage.RiskFactor.niceToString()}</th>
          <td className="table-light"><input className='' style={{ maxWidth: 40, border: 0 }} ref={riskRef} type='number' defaultValue={25} onChange={forceUpdate} />% = <strong>{Math.round(planValue * (riskRef.current ? Number(riskRef.current.value) : 25) / 100 + planValue)}</strong></td>
        </tr>
      </tbody>
    </table>
  </div>);
}
