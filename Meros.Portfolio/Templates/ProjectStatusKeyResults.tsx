import React from "react";
import { AutoLine, FontAwesomeIcon, NumberLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { GoalEntity, PlannedBudgetEntity, PlannedCapacityEntity, ProjectStatusKeyResultsMixin } from "../Meros.Portfolio";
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
      <legend>{ctx.niceName(a => a.goals)}</legend>
      {
        mlistItemContext(p.ctx.subCtx(a => a.goals))
          .map((gr, i) =>
            <div key={i} className="mb-2">
              <NumberLine ctx={gr.subCtx(a => a.progress)} label={<>
                {getToString(gr.value.goal)}
                <EntityLink className={classes("sf-line-button", "sf-view")}
                  lite={gr.value.goal}>
                  <FontAwesomeIcon icon="arrow-right" title={EntityControlMessage.View.niceToString()} />
                </EntityLink>
              </>} />
            </div>
          )
      }
    </fieldset>
  );
}
