import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityCombo, CheckboxLine, EntityStrip } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { IDomainEntity, PlanningGroupEntity, ProjectEntity, ProjectMessage } from '../../../Meros.Project/Meros.Project'
import { EstimationSizeEntity, PSCImportModel, PSCMessage, GoalEntity, RequirementEntity, RequirementOperation, RequirementFilterModel, RequirementMessage } from '../Meros.PlanningProject.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { PSCClient } from '../PSCClient'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import PSCEditor, { applyOldData, NodeInfo } from './PSCEditor'
import { softCast } from '../../../../Framework/Signum/React/Globals'
import { DateTime } from 'luxon'
import { SearchValueLine } from '@framework/Search';
import { ProjectWorkPackageEntity } from '../../WorkPackage/Meros.PlanningProject.WorkPackage';


export default function RequirementsPSC(p: { domain: Lite<IDomainEntity>, innerRef?: React.Ref<IHasChanges> }): React.JSX.Element {

  var hasWriteAccess = React.useMemo(() => RequirementEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const estimationSizes = Finder.useFetchAllLite(EstimationSizeEntity, []);

  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo<RequirementEntity>[]) => Finder.fetchEntities({
    queryName: RequirementEntity,
    filterOptions: [
      { token: RequirementEntity.token(p => p.entity.domain), value: p.domain },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo<RequirementEntity>>({ node: n }));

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

    var newNode = RequirementEntity.New({ domain: p.domain, creationDate: DateTime.now().toISO(), inOut: 'IN', source: 'Internal', type: 'Funcitonal' });

    return applyOldData(nodeInfoList, list, oldData, hasWriteAccess, newNode);
  }), [p.domain], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  if (nodes === undefined || estimationSizes === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <PSCEditor
      type={RequirementEntity}
      nodes={nodes}
      reloadNodes={reloadNodes}
      domain={p.domain}
      saveOperationKey={RequirementOperation.Save.key}
      deleteOperationKey={RequirementOperation.Delete.key}
      moveOperationKey={RequirementOperation.Move.key}
      createSiblingOperationKey={RequirementOperation.CreateSibling.key}
      extraButtons={[
        <button type="button" className="btn btn-sm btn-outline-secondary me-3" onClick={e => {
          e.preventDefault();
          MessageModal.show({
            title: RequirementMessage.Summary.niceToString(),
            message: <RequirementSummary domain={p.domain} />,
            buttons: 'ok'
          }).then();
        }}>
          <FontAwesomeIcon aria-hidden={true} icon="list" className="me-1" />{RequirementMessage.Summary.niceToString()}
        </button>,
        <button type="button" className='btn btn-sm btn-outline-secondary ' onClick={async e => {
          e.preventDefault();
          var model = await Navigator.view(PSCImportModel.New({ domain: p.domain, updateExistingRecords: true }));

          if (!model)
            return;

          var res = await PSCClient.API.importPSCFromExcel(model, RequirementEntity);
          await MessageModal.show({
            title: "Import result",
            message: <div className='p-2'>
              {res.importedCount > 0 && <div className='alert alert-success'>{PSCMessage._0RowsWereImported.niceToString(res.importedCount)}</div>}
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
              <AutoLine ctx={ctx.subCtx(r => r.routeId)} label={RequirementEntity.nicePropertyName(r => r.id)} readOnly />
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
                  queryName: RequirementEntity,
                  orderOptions: [{ token: RequirementEntity.token(g => g.routeId), orderType: 'Ascending' }],
                  filterOptions: [
                    { token: RequirementEntity.token(a => a.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
                    { token: RequirementEntity.token(g => g.domain), value: ctx.value.domain, frozen: true },
                    { token: RequirementEntity.token(g => g.routeId), operation: 'NotStartsWith', value: ctx.value.routeId, frozen: true },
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
          <div className='row'>
            <div className="col-sm-4">
              {!ctx.value.isNew && <SearchValueLine ctx={ctx} label={() => ProjectWorkPackageEntity.nicePluralName()}
                searchControlProps={{ create: false }}
                findOptions={{
                  queryName: ProjectWorkPackageEntity,
                  filterOptions: [{ token: ProjectWorkPackageEntity.token(g => g.entity.requirements).any(), value: ctx.value, frozen: true }]
                }} 
              />}          
            </div>
            <div className="col-sm-8">
              <EntityStrip ctx={ctx.subCtx(r => r.targetGoals)} findOptions={{
                queryName: GoalEntity,
                filterOptions: [{ token: GoalEntity.token(pg => pg.domain), value: p.domain, frozen: true }]
              }} />
            </div>
          </div>
          <EntityStrip ctx={ctx.subCtx(r => r.dependencies)} findOptions={{
            queryName: RequirementEntity,
            filterOptions: [{ token: RequirementEntity.token(pg => pg.domain), value: p.domain, frozen: true }]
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

function RequirementSummary(p: { domain: Lite<IDomainEntity> }) {
  const forceUpdate = useForceUpdate();
  const model = React.useMemo(() => RequirementFilterModel.New(), []);
  const planRef = React.useRef<HTMLInputElement | null>(null);
  const riskRef = React.useRef<HTMLInputElement | null>(null);
  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'LabelColumns' });

  var result = useAPI(() => Finder.getResultTableTyped({
    queryName: RequirementEntity,
    filterOptions: [
      { token: RequirementEntity.token(pr => pr.entity.domain), value: p.domain },
      model.scope ? { token: RequirementEntity.token(pr => pr.entity.inOut), value: model.scope } : undefined
    ],
    groupResults: true,
  }, {
    minimum: RequirementEntity.token(pr => pr.entity.estimation?.min).sum(),
    maximum: RequirementEntity.token(pr => pr.entity.estimation?.max).sum(),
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
