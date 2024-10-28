import './PlanningTarget.css';
import React from "react";
import { AutoLine, CheckboxLine, EntityBaseController, EntityRepeater, EntityTable, NumberLine, TextAreaLine, TextBoxLine, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningMessage, PlanningTargetEntity, PlanningTargetType } from "../Meros.Career.Planning";
import { SkillLevelStrip } from "../../Skills/SkillLevelStrip";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { useAPI, useForceUpdate, useVersion } from "../../../../Framework/Signum/React/Hooks";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";
import { Color } from '../../../../Framework/Signum/React/Basics/Color';
import { SkillEntity, UserCertificateEntity, UserSkillEntity } from '../../Meros.Career';
import { is, JavascriptMessage, toLite } from '@framework/Signum.Entities';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { EntityLink } from '../../../../Framework/Signum/React/Search';
import { Navigator } from '@framework/Navigator';

export default function PlanningTarget(p: { ctx: TypeContext<PlanningTargetEntity>, deps: React.DependencyList, onUserSkillChanged: () => void, userSkills: UserSkillEntity[] }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'SrOnly' });
  const showSkills = ctx.value.type == "Learning" || ctx.value.type == "Experience";
  const user = ctx.findParent(PlanningEntity).user;
  const [icon, color] = getTargetTypeIcon(ctx.value.type);

  const [certVersion, updateCertVersion] = useVersion();

  const userCertificate = useAPI(() => Finder.fetchLites({
    queryName: UserCertificateEntity,
    filterOptions: [
      { token: UserCertificateEntity.token(c => c.user), value: user },
      { token: UserCertificateEntity.token(c => c.certificate), value: ctx.value.certificate }
    ]
  }).then(list => list.firstOrNull()), [user, ctx.value.certificate, certVersion], { avoidReset: true });

  if (userCertificate === undefined)
    return JavascriptMessage.loading.niceToString();

  var type = ctx.value.type;
  const completed = type == 'Certificate' ? userCertificate != null :
    (type == 'Learning' || type == 'Experience') && ctx.value.skillLevels.length > 0 ?
      ctx.value.skillLevels.filter(s => !p.userSkills?.some(us => is(us.skill, s.element.skill) && us.skillLevel && us.skillLevel >= s.element.level)).length == 0 : false;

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
          <h5 className="lead" style={{ color: color }}>{PlanningTargetType.niceToString(type)}</h5>
          {showSkills && <SkillLevelStrip ctx={ctx.subCtx(pt => pt.skillLevels, { formGroupStyle: 'Basic' })} user={user} onUserSkillChange={p.onUserSkillChanged} deps={p.deps} />}
          {ctx.value.type == 'Certificate' && <AutoLine ctx={ctx.subCtx(pt => pt.certificate, { formGroupStyle: 'Basic' })} onChange={forceUpdate}
            helpText={ctx.value.certificate && (userCertificate ? <EntityLink lite={userCertificate} onNavigated={updateCertVersion} /> : <a href="#" className="sf-line-button sf-create" onClick={async e => {
              e.preventDefault();
              await Navigator.view(UserCertificateEntity.New({ certificate: ctx.value.certificate!, user: user }));
              updateCertVersion();
            }}>{EntityBaseController.getCreateIcon()} {PlanningMessage.CreateCertificate.niceToString()}</a>)}

          />}
          <TextAreaLine valueHtmlAttributes={{ placeholder: "Write some text here...", className: 'hide-border mt-2', style: { marginTop: 5, marginBottom: 5, minHeight: (ctx.value.type == 'Text' || ctx.value.type == 'Certificate') ? "50px" : "20px" } }} ctx={ctx.subCtx(pt => pt.text)} />
        </div>
        <div className="col-sm-3">
          <div className='d-flex justify-content-end'>
            <input type='checkbox' size={30} checked={ctx.value.completed} style={{
              width: 30, height: 30,
              border: completed ? "2px solid green" : undefined,
              WebkitAppearance: !ctx.value.completed && completed ? 'none' : undefined
            }} title={PlanningTargetEntity.nicePropertyName(pt => pt.completed)}
              onChange={v => {
                ctx.value.completed = v.target.checked;
                ctx.value.modified = true;
                forceUpdate();
              }}/>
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
