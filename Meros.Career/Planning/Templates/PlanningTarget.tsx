import './PlanningTarget.css';
import React from "react";
import { AutoLine, CheckboxLine, EntityRepeater, EntityTable, NumberLine, TextAreaLine, TextBoxLine, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningTargetEntity, PlanningTargetType } from "../Meros.Career.Planning";
import { SkillDegreeStrip } from "../../Skills/SkillDegreeStrip";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { useForceUpdate } from "../../../../Framework/Signum/React/Hooks";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";
import { Color } from '../../../../Framework/Signum/React/Basics/Color';

export default function PlanningTarget(p: { ctx: TypeContext<PlanningTargetEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'SrOnly' });
  const showSkills = ctx.value.type == "Learning" || ctx.value.type == "Experience";
  var [icon, color] = getTargetTypeIcon(ctx.value.type);
  return (
    <div>
      <div className="row">
        <div className="col-sm-1">
          <div style={{
            background: Color.parse(color).withAlpha(.2).toString(),
            padding: "4px",
            borderRadius: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "50px",
            height: "50px",
          }}>
            <FontAwesomeIcon icon={icon} fontSize={30} color={color}  />
          </div>
        </div>
        <div className="col-sm-8">
          {showSkills && <SkillDegreeStrip ctx={ctx.subCtx(pt => pt.skillDegrees, { formGroupStyle: 'Basic' })} />}
          {ctx.value.type == 'Certificate' && <AutoLine ctx={ctx.subCtx(pt => pt.certificate, { formGroupStyle: 'Basic' })} />}
          <TextAreaLine valueHtmlAttributes={{ className: 'hide-border mt-2', style: { marginTop: 5, marginBottom: 5, minHeight: (ctx.value.type == 'Text' || ctx.value.type == 'Certificate') ? "50px" : "20px" } }} ctx={ctx.subCtx(pt => pt.text)} />
        </div>
        <div className="col-sm-3">
          <div className='d-flex justify-content-end'>
            <label className="mb-2"><input type='checkbox' size={30} checked={ctx.value.completed} style={{ width: 30, height: 30 }} title={PlanningTargetEntity.nicePropertyName(pt => pt.completed)}
              onChange={v => {
                ctx.value.completed = v.target.checked;
                ctx.value.modified = true;
                forceUpdate();
                }}></input>
            </label>
          </div>
          <div className='mt-1'><AutoLine ctx={ctx.subCtx(t => t.money)} valueHtmlAttributes={{ className: "hide-border" }} /></div>
          <div className='mt-1 hide-border'><AutoLine ctx={ctx.subCtx(t => t.endDate)} formGroupHtmlAttributes={{ className: "hide-border" }} /></div>
        </div>
      </div>
    </div>
  );
}

function getTargetTypeIcon(type: PlanningTargetType): [IconProp,  string] {
  switch (type) {
    case 'Certificate': return ['certificate', "gold"];
    case 'Learning': return ['book', "blue" ];
    case 'Experience': return ['hammer', "brown" ];
    case 'Text': return ['text', "green"];
    default: throw new Error("Planning target type is unknown :" + type);
  }
}
