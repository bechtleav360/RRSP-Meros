import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityStrip, EntityCombo, FindOptionsAutocompleteConfig, AutocompleteConfig } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, OperationMessage, getToString, is, newMListElement, toLite } from '@framework/Signum.Entities'
import * as Finder from '@framework/Finder'
import * as Navigator from '@framework/Navigator'
import * as Operations from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { PSCImportModel, PSCMessage, ProjectGoalEntity, ProjectRequirementEntity, ProjectRequirementOperation, RequirementFilterModel, RequirementMessage } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCConnection, CollaboratedUsers, API } from '../PSCClient'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';
import * as HelpClient from '@extensions/Signum.Help/HelpClient';

export default function ProjectRequirements(p: { project: Lite<ProjectEntity> }) {

  const [expandedLevel, setExpandedLevel] = React.useState(1);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectRequirementEntity.typeName}${projectId}`;

  const conn = useSignalRConnection("/api/pschub");
  const [focused, setFocused] = React.useState<ProjectRequirementEntity | null>(null);

  const [changedParents, setChangedParents] = React.useState<{ [parentId: string]: number }>({ 'Null': 0 });
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectRequirementEntity[]) => Finder.fetchEntities({
    queryName: ProjectRequirementEntity,
    filterOptions: [
      { token: ProjectRequirementEntity.token(p => p.entity.project), value: p.project },
      { token: ProjectRequirementEntity.token(p => p.entity.parent), value: null }
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ProjectRequirementEntity.New({ project: p.project, inOut: 'IN', origin: 'Internal', isFunctional: true });
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.inOut = oldItem.inOut;
      newItem.origin = oldItem.origin;
      newItem.isFunctional = oldItem.isFunctional;
      newItem.title = oldItem.title;
      newItem.targetGoals = oldItem.targetGoals.map(tg => newMListElement(tg.element));
      newItem.parent = oldItem.parent;
      newItem.estimation = oldItem.estimation;
      newItem.order = oldItem.order;
      newItem.description = oldItem.description;
      newItem.testCase = oldItem.testCase;
      newItem.ideal = oldItem.ideal;
      newItem.goal = oldItem.goal;
      newItem.minimum = oldItem.minimum;
    }
    setNewNodeSaved(false);
    list.push(newNode);
    return list;
  }), [p.project, changedParents['Null']], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadParents", (parents: string[]) => {
    setChangedParents(oldDic => {
      var newDic = { ...oldDic };
      parents.forEach(pn => {
        newDic[pn] = (newDic[pn] ?? 0) + 1;
      });
      return { ...newDic };
    });
  }, []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectRequirementEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = TypeContext.root(nodes.first());

  function handleFocus(node: ProjectRequirementEntity) {
    if (!focused) {
      setFocused(node);
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      return;
    }

    if (is(focused, node))
      return;

    if (!focused.isNew && GraphExplorer.hasChanges(focused)) {
      Operations.API.executeEntity(focused, ProjectRequirementOperation.Save).then(g => {
        setChangedParents(oldDic => {
          var newDic = { ...oldDic };
          var parentId = g.entity.parent?.id?.toString() ?? 'Null';
          newDic[parentId] = (newDic[parentId] ?? 0) + 1;
          return { ...newDic };
        });
        setFocused(node);
        conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
        return;
      });
    }
    
    setFocused(node);
    conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");    
  }

  function handleSave(node: ProjectRequirementEntity) {
    if (node.isNew)
      setNewNodeSaved(true);
    
    if (node.isNew || GraphExplorer.hasChanges(node)) {
      Operations.API.executeEntity(node, ProjectRequirementOperation.Save).then(g => reloadNodes());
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

          <button className="btn btn-sm btn-outline-secondary me-3" onClick={e => { e.preventDefault(); API.downloadExcelTemplate(); }}><FontAwesomeIcon icon="file-download" className="me-1" />{PSCMessage.DownloadTemplate.niceToString()}</button>

          <button className='btn btn-sm btn-outline-secondary ' onClick={async e => {
            e.preventDefault();
            var model = await Navigator.view(PSCImportModel.New({ project: p.project }));

            if (!model)
              return;

            var res = await API.importPSCFromExcel(model);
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
          }}>{PSCMessage.ImportFromExcel.niceToString()}</button>
        </div>
      </div>
      <table className="table " style={{ maxHeight: (window.visualViewport?.height ?? 600) - 220, overflow: 'auto', display: 'inline-block' }} >
        <thead className="table-secondary sticky-top">
          <tr>
            <th style={{ width: '5%' }} ></th>
            <th style={{ width: '5%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.routeId)}</th>
            <th style={{ width: '5%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.inOut)} <HelpIcon ctx={ctx.subCtx(p => p.inOut)} typeHelp={typeHelp} /></th>
            <th style={{ width: '6%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.origin)} <HelpIcon ctx={ctx.subCtx(p => p.origin)} typeHelp={typeHelp} /></th>
            <th style={{ width: '7%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.isFunctional)} <HelpIcon ctx={ctx.subCtx(p => p.isFunctional)} typeHelp={typeHelp} /></th>
            <th style={{ width: '13%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.title)} <HelpIcon ctx={ctx.subCtx(p => p.title)} typeHelp={typeHelp} /></th>
            <th style={{ width: '9%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.parent)} <HelpIcon ctx={ctx.subCtx(p => p.parent)} typeHelp={typeHelp} /></th>
            <th style={{ width: '9%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.targetGoals)} <HelpIcon ctx={ctx.subCtx(p => p.targetGoals)} typeHelp={typeHelp} /></th>
            <th style={{ width: '7%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.estimation)} <HelpIcon ctx={ctx.subCtx(p => p.estimation)} typeHelp={typeHelp} /></th>
            <th style={{ width: '3%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.order)} <HelpIcon ctx={ctx.subCtx(p => p.order)} typeHelp={typeHelp} /></th>
            <th style={{ width: '11%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.description)} <HelpIcon ctx={ctx.subCtx(p => p.description)} typeHelp={typeHelp} /></th>
            <th style={{ width: '7%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.testCase)} <HelpIcon ctx={ctx.subCtx(p => p.testCase)} typeHelp={typeHelp} /></th>
            <th style={{ width: '4%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.ideal)} <HelpIcon ctx={ctx.subCtx(p => p.ideal)} typeHelp={typeHelp} /></th>
            <th style={{ width: '4%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.goal)} <HelpIcon ctx={ctx.subCtx(p => p.goal)} typeHelp={typeHelp} /></th>
            <th style={{ width: '5%' }} >{ProjectRequirementEntity.nicePropertyName(g => g.minimum)} <HelpIcon ctx={ctx.subCtx(p => p.minimum)} typeHelp={typeHelp} /></th>
          </tr>
        </thead>
        <tbody>
          {nodes?.map(g => <NodeWithChildren key={g.id ?? "new"}
            node={g}
            level={1}
            expandedLevel={expandedLevel}
            parentsRefreshCount={changedParents}
            onSave={e => handleSave(e)} onRefresh={reloadNodes}
            onFocuse={e => handleFocus(e)}
            connections={connections ?? []}
          />)}
        </tbody>
      </table>
    </div>
  );
}

function NodeWithChildren(p: {
  node: ProjectRequirementEntity,
  level: number,
  expandedLevel: number,
  parentsRefreshCount: {[parentId: string]:number}
  onRefresh: () => void,
  onSave: (n: ProjectRequirementEntity) => void,
  onFocuse: (n: ProjectRequirementEntity) => void,
  connections: PSCConnection[],
}) {
  var node = p.node;
  const forceUpdate = useForceUpdate();
  const [expanded, setExpanded] = React.useState(false);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const children = useAPI((signal, oldData?: ProjectRequirementEntity[]) => node.isNew ? Promise.resolve([]) : Finder.fetchEntities({
    queryName: ProjectRequirementEntity,
    filterOptions: [
      { token: ProjectRequirementEntity.token(p => p.entity.project), value: node.project },
      { token: ProjectRequirementEntity.token(p => p.entity.parent), value: node },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.inOut = oldItem.inOut;
      newItem.origin = oldItem.origin;
      newItem.isFunctional = oldItem.isFunctional;
      newItem.title = oldItem.title;
      newItem.targetGoals = oldItem.targetGoals.map(tg => newMListElement(tg.element));
      newItem.parent = oldItem.parent;
      newItem.estimation = oldItem.estimation;
      newItem.order = oldItem.order;
      newItem.description = oldItem.description;
      newItem.testCase = oldItem.testCase;
      newItem.ideal = oldItem.ideal;
      newItem.goal = oldItem.goal;
      newItem.minimum = oldItem.minimum;
    }
    return list;
  }), [node.project, p.parentsRefreshCount[node.id?.toString()!]], { avoidReset: true });

  if (children === undefined)
    return null;
  
  var focusedUsers = p.connections.filter(c => node.isNew ? c.focusedId == "New" : c.focusedId == node.id!.toString());
  var ctx = TypeContext.root(node).subCtx({ formGroupStyle: 'None', readOnly: !p.node.isNew && p.connections.some(c => c.focusedId == node.id?.toString() && !is(c.user, toLite(AppContext.currentUser! as UserEntity))) ? true : undefined });
  var isExpanded = expanded || p.expandedLevel > p.level;

  return (
    <>
      <tr key={node.id} onFocus={e => !ctx.readOnly && p.onFocuse(node)} style={!node.isNew && node.modified ? { borderColor: 'orange', borderWidth: '2px' } : {}}>
        <td>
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
          }}><FontAwesomeIcon icon="xmark-circle" color='gray' /></a>}
          {!node.isNew && <a href="#" style={{ visibility: children.length == 0 ? 'hidden' : undefined }} onClick={e => {
            e.preventDefault();
            setExpanded(a => !a);
          }}><FontAwesomeIcon icon={isExpanded ? "chevron-down" : "chevron-right"} /></a>}
          {node.isNew && <a href="#" onClick={e => {
            e.preventDefault();
            p.onSave(node);
          }}><FontAwesomeIcon icon="check-circle" color='primary' size='2x' /></a>}
        </td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.routeId)} readOnly />
          {focusedUsers.length > 0 && <div className='d-flex' style={{ backgroundColor: focusedUsers.length > 1 && !node.isNew ? 'red' : undefined }}>
            {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)}
          </div>}

        </td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.inOut)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.origin)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.isFunctional)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.title)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><EntityLine ctx={ctx.subCtx(g => g.parent)}
          itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }} 
          findOptions={{
            queryName: ProjectRequirementEntity,
            orderOptions: [{ token: ProjectRequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
            filterOptions: [
              { token: ProjectRequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
              { token: ProjectRequirementEntity.token(g => g.project), value: node.project, frozen: true },
              { token: ProjectRequirementEntity.token(g => g.routeId), operation: 'NotStartsWith', value: node.routeId, frozen: true },
            ],
            includeDefaultFilters: false
          }} onChange={forceUpdate}/></td>
        <td style={{ padding: '2px' }}><EntityStrip ctx={ctx.subCtx(g => g.targetGoals)}
          onItemContainerHtmlAttributes={a => ({ style: { maxWidth: 140, whiteSpace: 'nowrap', overflow: 'clip' } })} 
        findOptions={{
          queryName: ProjectGoalEntity,
          orderOptions: [{ token: ProjectGoalEntity.token(g => g.routeId), orderType: 'Ascending' }],
          filterOptions: [{ token: ProjectGoalEntity.token(g => g.project), value: node.project, frozen: true }]
          }} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><EntityCombo ctx={ctx.subCtx(g => g.estimation)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.order)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.description)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.testCase)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.ideal)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.goal)} onChange={forceUpdate} /></td>
        <td style={{ padding: '2px' }}><AutoLine ctx={ctx.subCtx(g => g.minimum)} onChange={forceUpdate} /></td>
      </tr>
      {isExpanded && children.map(n => <NodeWithChildren key={n.id}
        node={n}
        level={p.level + 1}
        expandedLevel={p.expandedLevel}
        parentsRefreshCount={p.parentsRefreshCount}
        onSave={p.onSave}
        onRefresh={p.onRefresh}
        onFocuse={e => p.onFocuse(e)}
        connections={p.connections}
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
