import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EnumLine, FormGroup } from '@framework/Lines'
import { ExperienceEntity, UserSkillEntity, LearningEntity, SkillLevel, SkillInterest } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { Navigator } from '@framework/Navigator';
import { SkillClient } from '../SkillClient';
import { Color } from '@framework/Basics/Color';
import { useForceUpdate } from '@framework/Hooks';
import SelectorModal from '@framework/SelectorModal';
import { classes } from '@framework/Globals';
import { newMListElement, toLite } from '@framework/Signum.Entities';



export default function UserSkill(p: { ctx: TypeContext<UserSkillEntity> }): React.JSX.Element {

  function getKeywords(level: SkillLevel) {
    return level == "Beginner" ? ctx.value.skill.keywordsBeginner :
      level == "Intermediate" ? ctx.value.skill.keywordsIntermediate :
        level == "Advanced" ? ctx.value.skill.keywordsAdvanced :
          level == "Master" ? ctx.value.skill.keywordsMaster :
            null
  }

  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.skill)} />
        </div>
        <div className="col-sm-4">
          <FormGroup ctx={ctx.subCtx(s => s.level)}>
            {id => <button id={id} className={classes(ctx.formControlClass, ctx.value.level == null ? "sf-mandatory" : null)} onClick={async () => {


              var newLevel = await SelectorModal.chooseEnum(SkillLevel, undefined, {
                buttonDisplay: level => <div className="text-start">
                  <span style={SkillClient.skillLevelStyle(level)} className="px-2">{SkillLevel.niceToString(level)}</span>
                  <small className="ms-2 text-muted">{getKeywords(level)}</small>
                </div>
              });

              if (newLevel) {
                ctx.value.level = newLevel;
                ctx.value.modified = true;
                forceUpdate();
              }

            }}>
              {ctx.value.level == null ? <span> - </span> :
                <div className="text-start">
                  <span style={SkillClient.skillLevelStyle(ctx.value.level)} className="px-2">{SkillLevel.niceToString(ctx.value.level)}</span>
                  <small className="ms-2 text-muted">{getKeywords(ctx.value.level)}</small>
                </div>
              }
            </button>
            }
          </FormGroup>
        </div>
        <div className="col-sm-2">
          <EnumLine ctx={ctx.subCtx(s => s.interest)} onRenderDropDownListItem={ddl => ddl.value == null ? <span>{ddl.label}</span> : <span className="px-2">
            <FontAwesomeIcon
              icon={ddl.value as SkillInterest == "High" ? "arrow-circle-up" : "arrow-circle-down"}
             /> {SkillInterest.niceToString(ddl.value)}</span>} />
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
