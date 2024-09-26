import React from "react";
import { AutoLine, CheckboxLine, EntityRepeater, EntityTable, TextAreaLine, TextBoxLine, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningTargetEntity, PlanningTargetType } from "../Meros.Career.Planning";
import { SkillDegreeStrip } from "../../Skills/SkillDegreeStrip";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { useForceUpdate } from "../../../../Framework/Signum/React/Hooks";

export default function PlanningTarget(p: { ctx: TypeContext<PlanningTargetEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 4 });
  return (
    <div>
      <div className="row align-items-center">
        <div className="col-sm-2">
          <FontAwesomeIcon icon={getTargetTypeIcon(ctx.value.type)} fontSize={20} style={{ position: 'relative', top: -25, left: -15 }} />
        </div>
        <div className="col-sm-8 text-end">
          <FontAwesomeIcon icon='euro-sign' />
          <FontAwesomeIcon icon='calendar' className='ms-2' />
          <FontAwesomeIcon icon='text' className='ms-2' />
        </div>
        <div className="col-sm-2">
          <div className='d-flex justify-content-end'>
            <input type='checkbox' size={30} checked={ctx.value.completed} style={{ width: 30, height: 30}}
              onChange={v => {
            ctx.value.completed = v.target.checked;
            ctx.value.modified = true;
            forceUpdate();
          }}></input>          
          </div>
        </div>
      </div>
      {ctx.value.text && <TextAreaLine ctx={ctx.subCtx(pt => pt.text, { formGroupStyle: 'Basic' })} />}

      <SkillDegreeStrip ctx={ctx.subCtx(pt => pt.skillDegrees)} />
    </div>
  );
}

function getTargetTypeIcon(type: PlanningTargetType): IconProp {
  switch (type) {
    case 'Certificate': return 'certificate';
    case 'Learning': return 'book';
    case 'Experience': return 'hammer';
    case 'Text': return 'text';
    default: throw new Error("Planning target type is unknown :" + type);
  }
}
