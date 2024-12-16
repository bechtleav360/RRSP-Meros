import './AgreementTarget.css';
import React from "react";
import { AutoLine, CheckboxLine, EntityBaseController, EntityRepeater, EntityTable, NumberLine, TextAreaLine, TextBoxLine, TypeContext } from "@framework/Lines";
import { AgreementEntity, AgreementMessage, AgreementTargetEntity, AgreementTargetType } from "../Meros.Career.Agreement";
import { SkillLevelAgreementStrip, SkillLevelStrip } from "../../Skills/SkillLevelStrip";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { useAPI, useForceUpdate, useVersion } from "../../../../Framework/Signum/React/Hooks";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";
import { Color } from '../../../../Framework/Signum/React/Basics/Color';
import { SkillEntity, UserCertificateEntity, UserSkillEntity, UserTrainingEntity } from '../../Meros.Career';
import { FrameMessage, is, JavascriptMessage, toLite } from '@framework/Signum.Entities';
import { Finder } from '../../../../Framework/Signum/React/Finder';
import { EntityLink, SearchValue } from '../../../../Framework/Signum/React/Search';
import { Navigator } from '@framework/Navigator';
import { getTypeInfo, PseudoType } from '@framework/Reflection';

export default function AgreementTarget(p: { ctx: TypeContext<AgreementTargetEntity>, active?: boolean, deps: React.DependencyList, onUserSkillChanged: () => void, userSkills: UserSkillEntity[] }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'SrOnly' });
  const showSkills = ctx.value.type == "Learning" || ctx.value.type == "Experience";
  const user = ctx.findParent(AgreementEntity).user;
  const [icon, color] = getTargetTypeIcon(ctx.value.type);

  const [certVersion, updateCertVersion] = useVersion();

  const [trainVersion, updateTrainVersion] = useVersion();

  const foUserCertificates = {
    queryName: UserCertificateEntity,
    filterOptions: [
      { token: UserCertificateEntity.token(c => c.user), value: user },
      { token: UserCertificateEntity.token(c => c.certificate), value: ctx.value.certificate }
    ]
  };

  const userCertificate = useAPI(() => Finder.fetchLites(foUserCertificates).then(list => list), [user, ctx.value.certificate, certVersion], { avoidReset: true });

  const foUserTrainings = {
    queryName: UserTrainingEntity,
    filterOptions: [
      { token: UserTrainingEntity.token(t => t.user), value: user },
      { token: UserTrainingEntity.token(t => t.training), value: ctx.value.training }
    ]
  };

  const userTraining = useAPI(() => Finder.fetchLites(foUserTrainings).then(list => list), [user, ctx.value.training, trainVersion], { avoidReset: true });

  if (userCertificate === undefined)
    return JavascriptMessage.loading.niceToString();

  if (userTraining === undefined)
    return JavascriptMessage.loading.niceToString();

  var type = ctx.value.type;
  const completed = type == 'Certificate' ? userCertificate != null :
    (type == 'Learning' || type == 'Experience') && ctx.value.skillLevels.length > 0 ?
      ctx.value.skillLevels.filter(s => !p.userSkills?.some(us => is(us.skill, s.element.skill) && us.skillLevel && us.skillLevel >= s.element.level)).length == 0 : false;

  return (
    <div>
      <div className="d-flex">
        <div className="me-2">
          <div style={{
            background: Color.parse(color).withAlpha(.2).toString(),
            padding: "4px",
            borderRadius: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "35px",
            height: "35px",
          }}>
            <FontAwesomeIcon icon={icon} fontSize={20} color={color}  />
          </div>
        </div>
        <div className="flex-grow-1">
          <h5 className="mt-2" style={{ color: color }}>{AgreementTargetType.niceToString(type)}</h5>
          {showSkills && <SkillLevelAgreementStrip ctx={ctx.subCtx(pt => pt.skillLevels, { formGroupStyle: 'Basic' })} user={user} onUserSkillChange={p.onUserSkillChanged} deps={p.deps} />}
          {ctx.value.type == 'Certificate' && <AutoLine ctx={ctx.subCtx(pt => pt.certificate, { formGroupStyle: 'Basic' })} onChange={forceUpdate}
            helpText={ctx.value.certificate && userCertificate &&
              (userCertificate.length == 0 ? <a href="#" className="sf-line-button sf-create" onClick={async e => {
                e.preventDefault();
                await Navigator.view(UserCertificateEntity.New({ certificate: ctx.value.certificate!, user: user }));
                updateCertVersion();
              }}>{EntityBaseController.getCreateIcon()} {newMessage(UserCertificateEntity)}</a> :
              userCertificate.length == 1 ? <EntityLink lite={userCertificate.single()} onNavigated={updateCertVersion} /> :
                <SearchValue findOptions={foUserCertificates} onExplored={updateCertVersion} />
              )}
          />}
          {ctx.value.type == 'Training' && <AutoLine ctx={ctx.subCtx(pt => pt.training, { formGroupStyle: "Basic" })} onChange={forceUpdate}
            helpText={ctx.value.training && userTraining &&
              (userTraining.length == 0 ? <a href="#" className="sf-line-button sf-create" onClick={async e => {
                e.preventDefault();
                await Navigator.view(UserTrainingEntity.New({ training: ctx.value.training!, user: user }));
                updateTrainVersion();
              }}>{EntityBaseController.getCreateIcon()} {newMessage(UserTrainingEntity)}</a> :
              userTraining.length == 1 ? <EntityLink lite={userTraining.single()} onNavigated={updateTrainVersion} /> :
                <SearchValue findOptions={foUserTrainings} onExplored={updateTrainVersion} />
              )}
        />}
          <TextAreaLine valueHtmlAttributes={{ placeholder: "Write some text here...", className: 'hide-border mt-2', style: { marginTop: 5, marginBottom: 5, minHeight: (ctx.value.type == 'Text' || ctx.value.type == 'Certificate') ? "50px" : "20px" } }} ctx={ctx.subCtx(pt => pt.text)} />
        </div>
        <div className="">
          <div className='d-flex justify-content-end'>
            <input type='checkbox' size={30} checked={ctx.value.completed} disabled={ctx.readOnly && !p.active} style={{
              width: 30, height: 30,
              border: completed ? "2px solid green" : undefined,
              WebkitAppearance: !ctx.value.completed && completed ? 'none' : undefined
            }} title={AgreementTargetEntity.nicePropertyName(pt => pt.completed)}
              onChange={v => {
                ctx.value.completed = v.target.checked;
                ctx.value.modified = true;
                forceUpdate();
              }}/>
          </div>
          <div className='mt-1 text-end ps-3'>
            <AutoLine ctx={ctx.subCtx(t => t.deadline)} formGroupStyle="Basic" />
          </div>
        </div>
      </div>
    </div>
  );
}

function getTargetTypeIcon(type: AgreementTargetType): [IconProp,  string] {
  switch (type) {
    case 'Certificate': return ['certificate', "goldenrod"];
    case 'Learning': return ['book', "blue" ];
    case 'Experience': return ['hammer', "brown"];
    case 'Training': return ['graduation-cap', "#0793da"];
    case 'Text': return ['text', "green"];
    default: throw new Error("Agreement target type is unknown :" + type);
  }
}

function newMessage(type: PseudoType) {
  const typeInfo = getTypeInfo(type)
  return FrameMessage.New0_G.niceToString().forGenderAndNumber(typeInfo.gender).formatWith(typeInfo.niceName)
}
