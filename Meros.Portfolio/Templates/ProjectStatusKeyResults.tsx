import React from "react";
import { AutoLine, FontAwesomeIcon, NumberLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { KeyResultEntity, KeyResultUpdateEmbedded, ObjectiveEntity, PlannedBudgetEntity, PlannedCapacityEntity, ProjectStatusKeyResultsMixin } from "../Meros.Portfolio";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";
import { EntityControlMessage, getToString } from "@framework/Signum.Entities";
import { mlistItemContext } from "@framework/TypeContext";
import { toNumberFormat } from "@framework/Reflection";
import { classes, roundTwoDecimals } from "@framework/Globals";
import { useForceUpdate } from "@framework/Hooks";
import { EntityLink } from "@framework/Search";

export default function ProjectStatusKeyResults(p: { ctx: TypeContext<ProjectStatusKeyResultsMixin> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <fieldset>
      <legend>{p.ctx.niceName(a => a.keyResults)}</legend>
      {
        mlistItemContext(p.ctx.subCtx(a => a.keyResults)).groupBy(a => a.value.keyResult.objective, obj => obj.id!.toString())
          .map((gr, i) =>
            <div key={i} className="mb-2">
              <h5>{getToString(gr.key)} <EntityLink className={classes("sf-line-button", "sf-view")}
                lite={gr.key}>
                <FontAwesomeIcon icon="arrow-right" title={EntityControlMessage.View.niceToString()} />
              </EntityLink></h5>
              <div>
                {gr.elements.map(kr => <KeyResult ctx={kr} />)}
              </div>
            </div>
          )
      }
    </fieldset>
  );
}

function KeyResult(p: { ctx: TypeContext<KeyResultUpdateEmbedded> }) {

  const format = toNumberFormat(p.ctx.memberInfo(a => a.currentValue).format);
  const forceUpdate = useForceUpdate();
  const kr = p.ctx.value.keyResult;

  return (
    <div className="my-2">
      <strong>
        {p.ctx.value.keyResult.title} 
      </strong>
      <div className="row">
        <div className="col-sm-6">
          {
            kr.baseValue != null &&
            kr.targetValue != null &&
            <NumberLine ctx={p.ctx.subCtx(a => a.currentValue)}
              helpText={<div className="me-4 text-end">
                <div><strong>{ObjectiveEntity.nicePropertyName(a => a.keyResults[0].element.baseValue)}:</strong> {format.format(kr.baseValue)}</div>
                <div><strong>{ObjectiveEntity.nicePropertyName(a => a.keyResults[0].element.targetValue)}:</strong> {format.format(kr.targetValue)}</div>
              </div>}
              extraButtons={() =>
                kr.baseValue != null &&
                kr.targetValue != null &&
                kr.currentValue != null &&
                <a href="#" className={classes("sf-line-button", "sf-view", "input-group-text")}
                  title={ObjectiveEntity.nicePropertyName(a => a.keyResults[0].element.progress)}
                  onClick={e => {
                    e.preventDefault()
                    p.ctx.value.progress = roundTwoDecimals(100 * (p.ctx.value.currentValue! - kr.baseValue!) / (kr.targetValue! - kr.baseValue!)) / 100;
                    p.ctx.value.modified = true;
                    forceUpdate();
                  }}>
                  <FontAwesomeIcon icon="calculator" />
                </a>}
            />
          }
        </div>
        <div className="col-sm-6">
          <NumberLine ctx={p.ctx.subCtx(a => a.progress)} />
        </div>
      </div>

    </div>
  );
}
