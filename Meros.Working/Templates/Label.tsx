import * as React from 'react'
import { LabelEntity, LabelMessage, ProjectEntity, TaskEntity } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, EntityCombo } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { useAPI, useForceUpdate } from '@framework/Hooks';
import '../Board/board.css'
import { Color } from '@framework/Basics/Color';
import { BillingRuleEntity, BillingScriptEntity } from '../../Billing/Agile360.Billing';
import { defaultGray } from '../WorkingClient';
import * as Navigator from '@framework/Navigator';
import { is, newMListElement, toLite } from '@framework/Signum.Entities';
import { fetchEntities, useInDBList } from '@framework/Finder';

export default function Label(p: { ctx: TypeContext<LabelEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  var isIteration = ctx.value.type?.kind == "Iteration";
  var projectLabelTypes = useInDBList(ctx.value.project, ProjectEntity.token(p => p.entity.labelTypes).element(), [ctx.value.project]);
  var hasBillingAccess = BillingScriptEntity.tryTypeInfo() != null;
  var billingScript = useAPI(() => !hasBillingAccess ? Promise.resolve(null) : fetchEntities({
    queryName: BillingScriptEntity,
    filterOptions: [{ token: BillingScriptEntity.token(a => a.project), value: ctx.value.project }],
  }), [ctx.value.project])?.firstOrNull(); // for standard user with billing: could have access to type but not in this project
  
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly={!ctx.value.isNew} />
        </div>
        <div className="col-sm-6">
          <EntityCombo ctx={ctx.subCtx(b => b.type)} onChange={forceUpdate}
            helpText={
             ctx.value.type && projectLabelTypes &&
                  !projectLabelTypes.some(l => is(l, toLite(ctx.value.type))) ? <span className="text-warning">{LabelMessage.WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration.niceToString(ctx.value.type.toStr)}</span> : 
              <span>{LabelMessage.SettingTheTypeGroupsLabelsTogetherInADropDownList.niceToString()}</span>}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(b => b.name)} onChange={() => forceUpdate()} />
        </div>
        <div className="col-sm-6 pt-4">
          <ValueLine ctx={ctx.subCtx(b => b.forPlanning)} inlineCheckbox />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-4">
          <ValueLine ctx={ctx.subCtx(t => t.color, { labelColumns: 4 })} onChange={() => forceUpdate()} />
        </div>
        <div className="col-sm-2">
          <ul className="task-tags mt-4">
            <li className="task-tag" style={{ backgroundColor: ctx.value.color || defaultGray, color: Color.tryParse(ctx.value.color || defaultGray)?.opositePole().toString() || "black" }} title={ctx.value.name}>{(ctx.value.name || "").etc(20)}</li>
          </ul>
        </div>
        <div className="col-sm-3">
          {isIteration && <ValueLine ctx={ctx.subCtx(b => b.sprintStart)} />}
        </div>
        <div className="col-sm-3">
          {isIteration && <ValueLine ctx={ctx.subCtx(b => b.sprintEnd)} />}
        </div>
      </div>

      {!ctx.value.isNew &&
        <div className="row">
        <div className="col-sm-6">
          <SearchValueLine ctx={ctx} findOptions={{
              queryName: TaskEntity,
              filterOptions: [{ token: TaskEntity.token(a => a.entity.labels).any(), value: ctx.value }]
            }} />
          </div>
          {hasBillingAccess &&
            <div className="col-sm-6">
              <SearchValueLine ctx={ctx} findOptions={{
                queryName: BillingScriptEntity,
                filterOptions: [
                  { token: BillingScriptEntity.token(a => a.entity.billingRules).any().append(br => br.ifLabels).any(), value: ctx.value }
                ]
              }} create onCreate={() => {
                if (billingScript) {
                  billingScript?.billingRules.push(newMListElement(BillingRuleEntity.New({
                    billingScript: toLite(billingScript),
                    ifLabels: [newMListElement(toLite(ctx.value))]
                  })));
                  return Navigator.view(billingScript);
                }
                return Promise.resolve(null);
              }
              } />
            </div>}
        </div>
      }
    </div>
  );
}
