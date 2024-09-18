import React from "react";
import { AutoLine, CheckboxLine, EntityRepeater, EntityTable, TextAreaLine, TextBoxLine, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningTargetEntity } from "../Meros.Career.Planning";
import { SkillDegreeStrip } from "../../Skills/SkillDegreeStrip";

export default function PlanningTarget(p: { ctx: TypeContext<PlanningTargetEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 4 });
  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(pt => pt.type) } />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(pt => pt.money) } />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(pt => pt.endDate) } />
        </div>
        <div className="col-sm-3">
          <CheckboxLine ctx={ctx.subCtx(pt => pt.completed) } inlineCheckbox />
        </div>
      </div>
      <TextAreaLine ctx={ctx.subCtx(pt => pt.text, { formGroupStyle: 'Basic' })} />

      <SkillDegreeStrip ctx={ctx.subCtx(pt => pt.skillDegrees)} />
    </div>
  );
}
