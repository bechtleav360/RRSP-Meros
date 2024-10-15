import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EnumLine, FormGroup, NumberLine } from '@framework/Lines'
import { ExperienceEntity, UserSkillEntity, SkillInterest, UserCareerPermission, TrainingEntity, UserTrainingEntity, SkillEntity, SkillLevelEmbedded, CertificateEntity, UserCertificateEntity, CareerPathEntity, UserCareerMixin } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { Navigator } from '@framework/Navigator';
import { SkillClient } from '../SkillClient';
import { Color } from '@framework/Basics/Color';
import { useForceUpdate } from '@framework/Hooks';
import SelectorModal from '@framework/SelectorModal';
import { classes } from '@framework/Globals';
import { newMListElement, toLite } from '@framework/Signum.Entities';
import { SkillLevelLine } from './SkillLevel';
import { isPermissionAuthorized } from '@framework/AppContext';
import { Finder } from '@framework/Finder';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';



export default function UserSkill(p: { ctx: TypeContext<UserSkillEntity> }): React.JSX.Element {

  const practice = Finder.useInDB(p.ctx.value.user, UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(uc => uc.practice));

  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly={!ctx.value.isNew} />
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
          {ctx.value.skill && <SkillLevelLine ctx={ctx.subCtx(s => s.skillLevelFromPrincipal)} skill={ctx.value.skill} practice={practice?? null} />}
        </div>
        <div className="col-sm-4 centered-cell ">
          {ctx.value.skill && <SkillLevelLine ctx={ctx.subCtx(s => s.skillLevel)} skill={ctx.value.skill} practice={practice ?? null} />}
          {ctx.value.skill && <SkillLevelLine ctx={ctx.subCtx(s => s.newSkillLevel)} skill={ctx.value.skill} strong practice={practice ?? null} />}
        </div>
        <div className="col-sm-4 centered-cell">
          {ctx.value.skill && <SkillLevelLine ctx={ctx.subCtx(s => s.skillLevelFromTalent)} skill={ctx.value.skill} practice={practice ?? null} />}

  
        </div>
      </div>


      {ctx.value.isNew || <div className="row">
        <div className="col-sm-6">
          <SearchControl
            title={<><FontAwesomeIcon icon="certificate" /> {CertificateEntity.nicePluralName()}</>}
            showTitle="h4"
            findOptions={{
              queryName: UserCertificateEntity,
              filterOptions: [
                { token: UserCertificateEntity.token(a => a.user), value: ctx.value.user },
                { token: UserCertificateEntity.token(a => a.certificate.entity?.skillLevels).element().append(a => a.skill), value: ctx.value.skill, removeElementWarning: true },
              ],
              columnOptionsMode: "ReplaceAll",
              columnOptions: [
                { token: UserCertificateEntity.token(a => a.id) },
                { token: UserCertificateEntity.token(a => a.date) },
                { token: UserCertificateEntity.token(a => a.certificate) },
                { token: UserCertificateEntity.token(a => a.certificate.entity?.skillLevels).element().append(a => a.level) }
              ],
              orderOptions: [
                { token: UserCertificateEntity.token(a => a.certificate.entity?.skillLevels).element().append(a => a.level), orderType: "Descending" }
              ]
            }} />

          <SearchControl
            title={<><FontAwesomeIcon icon="graduation-cap" /> {TrainingEntity.nicePluralName()}</>}
            showTitle="h4"
            findOptions={{
              queryName: UserTrainingEntity,
              filterOptions: [
                { token: UserTrainingEntity.token(a => a.user), value: ctx.value.user },
                { token: UserTrainingEntity.token(a => a.training.entity?.skillLevels).element().append(a => a.skill), value: ctx.value.skill, removeElementWarning: true },
              ],
              columnOptionsMode: "ReplaceAll",
              columnOptions: [
                { token: UserTrainingEntity.token(a => a.id) },
                { token: UserTrainingEntity.token(a => a.date) },
                { token: UserTrainingEntity.token(a => a.training) },
                { token: UserTrainingEntity.token(a => a.training.entity?.skillLevels).element().append(a => a.level) }
              ],
              orderOptions: [
                { token: UserTrainingEntity.token(a => a.training.entity?.skillLevels).element().append(a => a.level), orderType: "Descending" }
              ]
            }} />
        </div>
        <div className="col-sm-6">
          <SearchControl
            title={<><FontAwesomeIcon icon="tools" /> {ExperienceEntity.nicePluralName()}</>}
            showTitle="h4"
            findOptions={{
              queryName: ExperienceEntity,
              filterOptions: [
                { token: ExperienceEntity.token(a => a.user), value: ctx.value.user },
                { token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.skill), value: ctx.value.skill, removeElementWarning: true },
              ],
              columnOptionsMode: "ReplaceAll",
              columnOptions: [
                { token: ExperienceEntity.token(a => a.id) },
                { token: ExperienceEntity.token(a => a.projectName) },
                { token: ExperienceEntity.token(a => a.customer) },
                { token: ExperienceEntity.token(a => a.from) },
                { token: ExperienceEntity.token(a => a.to) },
                { token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.level) }
              ],
              orderOptions: [
                { token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.level), orderType: "Descending" }
              ]
            }}
            onCreate={async scl => Navigator.view(ExperienceEntity.New({
              user: ctx.value.user,
              usedSkills: [newMListElement(SkillLevelEmbedded.New({ skill: ctx.value.skill, level: ctx.value.skillLevel! }))]
            }))}
          />

      
        </div>
      </div>
      }
    </div>
  );
}
