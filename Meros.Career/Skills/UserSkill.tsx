import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EnumLine, FormGroup, NumberLine } from '@framework/Lines'
import { ExperienceEntity, UserSkillEntity, SkillInterest, UserCareerPermission, TrainingEntity, UserTrainingEntity, SkillEntity, SkillLevelEmbedded, CertificateEntity, UserCertificateEntity, CareerPathEntity, UserCareerMixin, SkillEvaluationStatus } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { Navigator } from '@framework/Navigator';
import { SkillClient } from '../SkillClient';
import { Color } from '@framework/Basics/Color';
import { useForceUpdate } from '@framework/Hooks';
import SelectorModal from '@framework/SelectorModal';
import { classes } from '@framework/Globals';
import { newMListElement, toLite } from '@framework/Signum.Entities';
import { SkillLevelLine, SkillLevelLineChecked } from './SkillLevel';
import { isPermissionAuthorized } from '@framework/AppContext';
import { Finder } from '@framework/Finder';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';



export default function UserSkill(p: { ctx: TypeContext<UserSkillEntity> }): React.JSX.Element {

  const userInfo = Finder.useInDBMany(p.ctx.value.user, {
    practice: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(uc => uc.practice),
    skillEvaluationStatus: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(uc => uc.skillEvaluationStatus),
  });

  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly={!ctx.value.isNew}
            helpText={userInfo == null || userInfo.skillEvaluationStatus == "Idle" ? null :
              <span>{SkillEvaluationStatus.niceTypeName()}: <strong>{SkillEvaluationStatus.niceToString(userInfo.skillEvaluationStatus)}</strong></span> } />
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

      {userInfo && ctx.value.skill &&
        <div className="row">
          <div className="col-sm-4 centered-cell">
            <SkillLevelLine ctx={ctx.subCtx(s => s.skillLevelFromTalent)} skill={ctx.value.skill} practice={userInfo?.practice ?? null}
              onChange={() => { ctx.value.talentAnswered = true; forceUpdate(); }}
              labelIcon={<FontAwesomeIcon icon="check" style={{ visibility: ctx.value.talentAnswered ? undefined : "hidden" }} className="me-2" color="green" title={UserSkillEntity.nicePropertyName(a => a.talentAnswered)} />}
            />
          </div>
          <div className="col-sm-4 centered-cell">
            {userInfo.skillEvaluationStatus == "Idle" ?
              <SkillLevelLine ctx={ctx.subCtx(s => s.skillLevel)} skill={ctx.value.skill} strong practice={userInfo?.practice ?? null} /> :
              <SkillLevelLineChecked ctx={ctx.subCtx(s => s.newSkillLevel)} oldValue={ctx.value.skillLevel} skill={ctx.value.skill} practice={userInfo?.practice ?? null} />
            }
          </div>
          <div className="col-sm-4 centered-cell">
            <SkillLevelLine ctx={ctx.subCtx(s => s.skillLevelFromPrincipal)} skill={ctx.value.skill} practice={userInfo?.practice ?? null}
              onChange={() => { ctx.value.principalAnswered = true; forceUpdate(); }}
              labelIcon={<FontAwesomeIcon icon="check" style={{ visibility: ctx.value.principalAnswered ? undefined : "hidden" }} className="me-2" color="green" title={UserSkillEntity.nicePropertyName(a => a.principalAnswered)} />} />
          </div>
        </div>
      }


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
                { token: UserCertificateEntity.token(a => a.certificate.entity?.skillLevels).element().append(a => a.level), orderType: "Descending" },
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
                { token: UserTrainingEntity.token(a => a.startDate) },
                { token: UserTrainingEntity.token(a => a.endDate) },
                { token: UserTrainingEntity.token(a => a.training) },
                { token: UserTrainingEntity.token(a => a.training.entity?.skillLevels).element().append(a => a.level) }
              ],
              orderOptions: [
                { token: UserTrainingEntity.token(a => a.training.entity?.skillLevels).element().append(a => a.level), orderType: "Descending" },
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
                { token: ExperienceEntity.token(a => a.entity.usedSkills).any(), value: ctx.value.skill },
              ],
              orderOptions: [
                { token: ExperienceEntity.token(a => a.from), orderType: "Descending" }
              ]
            }}
            onCreate={async scl => Navigator.view(ExperienceEntity.New({
              user: ctx.value.user,
              usedSkills: [newMListElement(ctx.value.skill)]
            }))}
          />

      
        </div>
      </div>
      }
    </div>
  );
}
