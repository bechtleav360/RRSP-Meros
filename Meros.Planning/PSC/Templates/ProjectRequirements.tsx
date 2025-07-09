import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityCombo, CheckboxLine, EntityStrip } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { PlanningGroupEntity, ProjectEntity, ProjectMessage } from '../../../Meros.Project/Meros.Project'
import { EstimationSizeEntity, PSCImportModel, PSCMessage, ProjectGoalEntity, ProjectRequirementEntity, ProjectRequirementOperation, RequirementFilterModel, RequirementMessage } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { PSCClient } from '../PSCClient'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'
import { DateTime } from 'luxon'


export default function ProjectRequirements(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => ProjectRequirementEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const estimationSizes = Finder.useFetchAllLite(EstimationSizeEntity, []);

  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<ProjectRequirementEntity>[]) => Finder.fetchEntities({
    queryName: ProjectRequirementEntity,
    filterOptions: [
      { token: ProjectRequirementEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<ProjectRequirementEntity>>({ node: n }));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem?.node.id)?.node;
      if (newItem) {
        newItem.creationDate = oldItem.node.creationDate;
        newItem.inOut = oldItem.node.inOut;
        newItem.source = oldItem.node.source;
        newItem.type = oldItem.node.type;
        newItem.priority = oldItem.node.priority;
        newItem.status = oldItem.node.status;
        newItem.title = oldItem.node.title;
        newItem.targetGoals = [...oldItem.node.targetGoals];
        newItem.parent = oldItem.node.parent;
        newItem.estimation = oldItem.node.estimation;
        newItem.order = oldItem.node.order;
        newItem.description = oldItem.node.description;
        newItem.acceptanceCriteria = oldItem.node.acceptanceCriteria;
        newItem.dependencies = [...oldItem.node.dependencies];
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    var newNode = ProjectRequirementEntity.New({ project: p.project, creationDate: DateTime.now().toISO(), inOut: 'IN', source: 'Internal', type: 'Funcitonal' });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, newNode);
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined || estimationSizes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={ProjectRequirementEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      project={p.project}
      saveOperationKey={ProjectRequirementOperation.Save.key}
      deleteOperationKey={ProjectRequirementOperation.Delete.key}
      moveOperationKey={ProjectRequirementOperation.Move.key}
      createSiblingOperationKey={ProjectRequirementOperation.CreateSibling.key}
      extraButtons={[
        <button className="btn btn-sm btn-outline-secondary me-3" onClick={e => {
          e.preventDefault();
          MessageModal.show({
            title: RequirementMessage.Summary.niceToString(),
            message: <RequirementSummary project={p.project} />,
            buttons: 'ok'
          }).then();
        }}>
          <FontAwesomeIcon icon="list" className="me-1" />{RequirementMessage.Summary.niceToString()}
        </button>,
        <button className='btn btn-sm btn-outline-secondary ' onClick={async e => {
          e.preventDefault();
          var model = await Navigator.view(PSCImportModel.New({ project: p.project, updateExistingRecords: true }));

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
        }}>
          {PSCMessage.ImportFromExcel.niceToString()}
        </button>
      ]}
      hasWriteAccess={hasWriteAccess}
      detailView={ctx => {
        return (<div>

          <div className="row">
            <div className="col-sm-2">
              <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={ProjectRequirementEntity.nicePropertyName(r => r.id)} readOnly />
            </div>
            <div className="col-sm-10">
              <AutoLine ctx={ctx.subCtx(r => r.title)} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-4">
              <EntityLine ctx={ctx.subCtx(r => r.parent)}
                itemHtmlAttributes={{ style: { whiteSpace: 'nowrap', overflow: 'clip' } }}
                findOptions={{
                  queryName: ProjectRequirementEntity,
                  orderOptions: [{ token: ProjectRequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: ProjectRequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                    { token: ProjectRequirementEntity.token(g => g.project), value: ctx.value.project, frozen: true },
                    { token: ProjectRequirementEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
                  ]
                }} />
              <AutoLine ctx={ctx.subCtx(r => r.inOut)} />
              <AutoLine ctx={ctx.subCtx(r => r.priority)} />

            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(r => r.source)} />
              <EntityCombo ctx={ctx.subCtx(r => r.estimation)} extraButtons={vl => <span className="input-group-text">{ProjectMessage.PD.niceToString()}</span>} />
              <AutoLine ctx={ctx.subCtx(r => r.status)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(r => r.creationDate)} />
              <AutoLine ctx={ctx.subCtx(r => r.type)} />
              <AutoLine ctx={ctx.subCtx(r => r.order)} />
            </div>
          </div>
          <EntityStrip ctx={ctx.subCtx(r => r.targetGoals)} findOptions={{
            queryName: ProjectGoalEntity,
            filterOptions: [{ token: ProjectGoalEntity.token(pg => pg.project), value: p.project, frozen: true }]
          }} />
          <EntityStrip ctx={ctx.subCtx(r => r.dependencies)} findOptions={{
            queryName: ProjectRequirementEntity,
            filterOptions: [{ token: ProjectRequirementEntity.token(pg => pg.project), value: p.project, frozen: true }]
          }} />
          <HtmlEditorLine ctx={ctx.subCtx(r => r.description)}
            readOnly={ctx.readOnly}
            small
            htmlAttributes={{ style: { minHeight: 140 } }}
          />
          <HtmlEditorLine ctx={ctx.subCtx(r => r.acceptanceCriteria)} 
            readOnly={ctx.readOnly}
            small
            htmlAttributes={{ style: { minHeight: 140 } }}
          />
        </div>);        
      }}
    />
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
