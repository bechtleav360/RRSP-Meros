import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EnumLine, FormGroup, NumberLine } from '@framework/Lines'
import { ExperienceEntity, UserSkillEntity, LearningEntity, SkillInterest, UserCareerPermission } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { Navigator } from '@framework/Navigator';
import { SkillClient } from '../SkillClient';
import { Color } from '@framework/Basics/Color';
import { useForceUpdate } from '@framework/Hooks';
import SelectorModal from '@framework/SelectorModal';
import { classes } from '@framework/Globals';
import { newMListElement, toLite } from '@framework/Signum.Entities';
import { StarLevelLine } from './SkillLevel';
import { isPermissionAuthorized } from '@framework/AppContext';



export default function UserSkill(p: { ctx: TypeContext<UserSkillEntity> }): React.JSX.Element {

  var isCompleted = p.ctx.value.skillLevel != null || (p.ctx.value.skillLevelFromPrincipal != null && p.ctx.value.skillLevelFromTalent != null);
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
          <AutoLine ctx={ctx.subCtx(s => s.state)} readOnly />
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
          {ctx.value.skill && (isPermissionAuthorized(UserCareerPermission.ShowAlwaysSkillLevelFromPrincipal) || isCompleted)  && <StarLevelLine ctx={ctx.subCtx(s => s.skillLevelFromPrincipal)} skill={ctx.value.skill} />}
        </div>
        <div className="col-sm-4 centered-cell ">
          {ctx.value.skill && (isPermissionAuthorized(UserCareerPermission.ShowAlwaysSkillLevelFromTalent) && isPermissionAuthorized(UserCareerPermission.ShowAlwaysSkillLevelFromPrincipal) || isCompleted) && < StarLevelLine ctx={ctx.subCtx(s => s.skillLevel)} skill={ctx.value.skill} />}
        </div>
        <div className="col-sm-4 centered-cell">
          {ctx.value.skill && (isPermissionAuthorized(UserCareerPermission.ShowAlwaysSkillLevelFromTalent) || isCompleted) && < StarLevelLine ctx={ctx.subCtx(s => s.skillLevelFromTalent)} skill={ctx.value.skill} />}

  
        </div>
      </div>

      {ctx.value.isNew || <SearchControl
        title={<><FontAwesomeIcon icon="graduation-cap" /> {LearningEntity.nicePluralName()}</>}
        showTitle="h4"
        findOptions={{
        queryName: LearningEntity,
        filterOptions: [
          { token: LearningEntity.token(a => a.user), value: ctx.value.user },
          { token: LearningEntity.token(a => a.skill), value: ctx.value.skill },
        ],
      }} />}

      {ctx.value.isNew || <SearchControl
        title={<><FontAwesomeIcon icon="tools" /> {ExperienceEntity.nicePluralName()}</>}
        showTitle="h4"
        findOptions={{
          queryName: ExperienceEntity,
          filterOptions: [
            { token: ExperienceEntity.token(a => a.user), value: ctx.value.user },
            { token: ExperienceEntity.token(a => a.entity.usedSkills).any(), value: ctx.value.skill },
          ],
        }}
        onCreate={async scl => Navigator.view(ExperienceEntity.New({ user: ctx.value.user, usedSkills: [newMListElement(ctx.value.skill)] }))}

      />}
    </div>
  );
}
