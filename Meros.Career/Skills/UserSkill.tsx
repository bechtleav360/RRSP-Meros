import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EnumLine, FormGroup, NumberLine } from '@framework/Lines'
import { ExperienceEntity, UserSkillEntity, SkillInterest, UserCareerPermission, TrainingEntity, UserTrainingEntity, SkillEntity, SkillDegreeEmbedded, CertificateEntity, UserCertificateEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { Navigator } from '@framework/Navigator';
import { SkillClient } from '../SkillClient';
import { Color } from '@framework/Basics/Color';
import { useForceUpdate } from '@framework/Hooks';
import SelectorModal from '@framework/SelectorModal';
import { classes } from '@framework/Globals';
import { newMListElement, toLite } from '@framework/Signum.Entities';
import { SkillDegreeLine } from './SkillDegree';
import { isPermissionAuthorized } from '@framework/AppContext';



export default function UserSkill(p: { ctx: TypeContext<UserSkillEntity> }): React.JSX.Element {

  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.skill)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-3">
          <EnumLine ctx={ctx.subCtx(s => s.interestFromTalent)} onRenderDropDownListItem={ddl => ddl.value == null ? <span>{ddl.label}</span> : <span className="px-2">
            <FontAwesomeIcon
              icon={ddl.value as SkillInterest == "High" ? "arrow-circle-up" : "arrow-circle-down"}
            /> {SkillInterest.niceToString(ddl.value)}</span>} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-4 centered-cell">
          {ctx.value.skill && <SkillDegreeLine ctx={ctx.subCtx(s => s.skillDegreeFromPrincipal)} skill={ctx.value.skill} />}
        </div>
        <div className="col-sm-4 centered-cell ">
          {ctx.value.skill && <SkillDegreeLine ctx={ctx.subCtx(s => s.skillDegree)} skill={ctx.value.skill} />}
          {ctx.value.skill && <SkillDegreeLine ctx={ctx.subCtx(s => s.newSkillDegree)} skill={ctx.value.skill} strong />}
        </div>
        <div className="col-sm-4 centered-cell">
          {ctx.value.skill && <SkillDegreeLine ctx={ctx.subCtx(s => s.skillDegreeFromTalent)} skill={ctx.value.skill} />}

  
        </div>
      </div>


      {ctx.value.isNew || <div className="row">
        <div className="col-sm-4">
          <SearchControl
            title={<><FontAwesomeIcon icon="certificate" /> {CertificateEntity.nicePluralName()}</>}
            showTitle="h4"
            findOptions={{
              queryName: UserCertificateEntity,
              filterOptions: [
                { token: UserCertificateEntity.token(a => a.user), value: ctx.value.user },
                { token: UserCertificateEntity.token(a => a.certificate.entity?.skillDegrees).element().append(a => a.skill), value: ctx.value.skill, removeElementWarning: true },
              ],
              columnOptionsMode: "Add",
              columnOptions: [
                { token: UserCertificateEntity.token(a => a.certificate.entity?.skillDegrees).element().append(a => a.degree) }
              ],
              orderOptions: [
                { token: UserCertificateEntity.token(a => a.certificate.entity?.skillDegrees).element().append(a => a.degree), orderType: "Descending" }
              ]
            }} />
        </div>
        <div className="col-sm-4">
          <SearchControl
            title={<><FontAwesomeIcon icon="graduation-cap" /> {TrainingEntity.nicePluralName()}</>}
            showTitle="h4"
            findOptions={{
              queryName: UserTrainingEntity,
              filterOptions: [
                { token: UserTrainingEntity.token(a => a.user), value: ctx.value.user },
                { token: UserTrainingEntity.token(a => a.training.entity?.skillDegrees).element().append(a => a.skill), value: ctx.value.skill, removeElementWarning: true },
              ],
              columnOptionsMode: "Add",
              columnOptions: [
                { token: UserTrainingEntity.token(a => a.training.entity?.skillDegrees).element().append(a => a.degree) }
              ],
              orderOptions: [
                { token: UserTrainingEntity.token(a => a.training.entity?.skillDegrees).element().append(a => a.degree), orderType: "Descending" }
              ]
            }} />
        </div>
        <div className="col-sm-4">
          <SearchControl
            title={<><FontAwesomeIcon icon="tools" /> {ExperienceEntity.nicePluralName()}</>}
            showTitle="h4"
            findOptions={{
              queryName: ExperienceEntity,
              filterOptions: [
                { token: ExperienceEntity.token(a => a.user), value: ctx.value.user },
                { token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.skill), value: ctx.value.skill, removeElementWarning: true },
              ],
              columnOptionsMode: "Add",
              columnOptions: [
                { token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.degree) }
              ],
              orderOptions: [
                { token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.degree), orderType: "Descending" }
              ]
            }}
            onCreate={async scl => Navigator.view(ExperienceEntity.New({
              user: ctx.value.user,
              usedSkills: [newMListElement(SkillDegreeEmbedded.New({ skill: ctx.value.skill }))]
            }))}
          />
        </div>
      </div>
      }
    </div>
  );
}
