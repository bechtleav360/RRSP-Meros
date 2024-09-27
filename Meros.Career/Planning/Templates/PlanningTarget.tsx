import React from "react";
import { AutoLine, CheckboxLine, EntityRepeater, EntityTable, TextAreaLine, TextBoxLine, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningTargetEntity, PlanningTargetType } from "../Meros.Career.Planning";
import { SkillDegreeStrip } from "../../Skills/SkillDegreeStrip";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { useForceUpdate } from "../../../../Framework/Signum/React/Hooks";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";

export default function PlanningTarget(p: { ctx: TypeContext<PlanningTargetEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'LabelColumns', labelColumns: 4 });
  return (
    <div>
      <div className="row align-items-center">
        <div className="col-sm-1">
          <FontAwesomeIcon icon={getTargetTypeIcon(ctx.value.type)} fontSize={24} color='navy' style={{ position: 'relative', top: -30, left: -20 }} />
        </div>
        <div className="col-sm-4">
          <a href='#' onClick={async e => {
            e.preventDefault();
            var money = await AutoLineModal.show({
              propertyRoute: PlanningTargetEntity.propertyRouteAssert(t => t.money),
              modalSize: 'sm',
              initialValue: ctx.value.money

            });

            ctx.value.money = money;
            ctx.value.modified = true;
            forceUpdate();
          }} ><FontAwesomeIcon icon='euro-sign' /></a>
          <small className='ms-2'>{ctx.value.money}</small>
        </div>
        <div className="col-sm-4">
          <a href='#' onClick={async e => {
            e.preventDefault();
            var date = await AutoLineModal.show({
              propertyRoute: PlanningTargetEntity.propertyRouteAssert(t => t.endDate),
              modalSize: 'sm',
              initialValue: ctx.value.endDate
            });
            ctx.value.endDate = date;
            ctx.value.modified = true;
            forceUpdate();
          }} ><FontAwesomeIcon icon='calendar' /></a>
          <small className='ms-2'>{ctx.value.endDate}</small>
        </div>
        <div className="col-sm-1">
          {!ctx.value.text && <a href='#' onClick={async e => {
            e.preventDefault();
            var text = await AutoLineModal.show({
              propertyRoute: PlanningTargetEntity.propertyRouteAssert(t => t.text),
              initialValue: ctx.value.text
            });
            ctx.value.text = text;
            ctx.value.modified = true;
            forceUpdate();
          }} ><FontAwesomeIcon icon='text' /></a>}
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
      {ctx.value.text && <TextAreaLine valueHtmlAttributes={{ style: { marginTop: 5, marginBottom: 5 } }} ctx={ctx.subCtx(pt => pt.text, { formGroupStyle: 'None' })} />}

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
