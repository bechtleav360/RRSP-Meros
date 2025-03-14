import * as React from 'react'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import { FontAwesomeIcon, FontAwesomeIconProps } from '@fortawesome/react-fontawesome'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { FormGroup, PropertyRoute, TypeContext } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { SkillClient } from '../SkillClient';
import { CareerPathStepEntity, CareerPathStepOperation, PracticeEntity, SalaryRangeEntity, SalaryRangeOperation, SkillLevelEmbedded, SkillEntity, SkillLiteModel, UserSkillEntity, UserSkillOperation, UserSkillEvaluationOperation } from '../Meros.Career';
import { classes } from '@framework/Globals';
import { Navigator } from '@framework/Navigator';
import { EntityControlMessage, getToString, is, JavascriptMessage, Lite, newMListElement, toLite } from '@framework/Signum.Entities';
import { QueryToken } from '@framework/FindOptions';
import { Operations } from '@framework/Operations';
import './SkillRating.css'
import { getTypeInfo, newLite } from '@framework/Reflection';
import { UserEntity, UserLiteModel } from '@extensions/Signum.Authorization/Signum.Authorization';
import { Finder } from '@framework/Finder';
import UserSkill from './UserSkill';
import { Color, Gradient } from '@framework/Basics/Color';
import Markdown from 'react-markdown';

export function SkillLevelLine(p: {
  ctx: TypeContext<number | null>,
  skill: SkillEntity,
  practice: Lite<PracticeEntity> | null,
  onChange?: () => void,
  strong?: boolean
  labelIcon?: React.ReactNode
}): React.JSX.Element | null {

  if (p.ctx.propertyRoute == null || p.ctx.binding.getIsHidden())
    return null;

  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !(p.ctx.readOnly || p.ctx.isMemberReadOnly());

  const level = hover ?? p.ctx.value;

  return (
    <FormGroup ctx={p.ctx} labelHtmlAttributes={{ style: { fontWeight: p.strong ? "bold" : undefined } }}
      labelIcon={p.labelIcon}
      helpText={level != null && <div style={{
        marginTop: hover ? "20px" : undefined,
        display: "inline-block",
        transition: "all 0.2s ease",
        textAlign: "left"
      }}>{getKeywordsMarkdown(p.skill, level, p.practice)}</div>}>
      {id => <div id={id}><div
        className={classes("level-rating",
          "mx-auto",
          p.ctx.value == null && p.ctx.propertyRoute?.member?.required && "sf-mandatory",
          p.ctx.error ? "sf-error" : undefined
        )}
        onClick={e => {
          if (editable) {
            var finalValue = getLevel(e, p.skill);
            p.ctx.value = p.ctx.value == finalValue ? null : finalValue;
            forceUpdate();
            p.onChange?.();
          }
        }}
        onMouseOver={e => editable && setHover(getLevel(e, p.skill))}
        onMouseLeave={() => editable && setHover(null)}>
        {Array.range(1, p.skill.numLevels + 1).map(i => {

          return (
            <button
              style={{
                cursor: editable ? "pointer" : "not-allowed",
                opacity: !editable ? .6 : undefined
              }}
              key={i}
            >
              {getLevelDiv(hover ?? p.ctx.value ?? 0, i, { hover: hover == i })}
            </button>
          );
        })}
      </div>
      </div>}
    </FormGroup>
  );
}


export function SkillLevelLineChecked(p: {
  ctx: TypeContext<number | null>,
  oldValue: number | null,
  skill: SkillEntity,
  practice: Lite<PracticeEntity> | null,
  onChange?: () => void, strong?: boolean,
}): React.JSX.Element | null {

  if (p.ctx.propertyRoute == null || p.ctx.binding.getIsHidden())
    return null;

  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !(p.ctx.readOnly || p.ctx.isMemberReadOnly());

  const level = hover ?? p.ctx.value;

  return (
    <FormGroup ctx={p.ctx}
      labelHtmlAttributes={{ style: { fontWeight: p.strong ? "bold" : undefined } }}
      helpText={level != null && <div style={{
        marginTop: hover ? "20px" : undefined,
        display: "inline-block",
        transition: "all 0.2s ease",
        textAlign: "left"
      }}>{getKeywordsMarkdown(p.skill, level, p.practice)}</div>}>
      {id => <div id={id}><div
        className={classes("level-rating",
          "mx-auto",
          p.ctx.value == null && p.ctx.propertyRoute?.member?.required && "sf-mandatory",
          p.ctx.error ? "sf-error" : undefined
        )}
        onClick={e => {
          if (editable) {
            var finalValue = getLevel(e, p.skill);
            p.ctx.value = p.ctx.value == finalValue ? null : finalValue;
            forceUpdate();
            p.onChange?.();
          }
        }}
        onMouseOver={e => editable && setHover(getLevel(e, p.skill))}
        onMouseLeave={() => editable && setHover(null)}>
        {Array.range(1, p.skill.numLevels + 1).map(i => {

          return (
            <button
              style={{
                cursor: editable ? "pointer" : "not-allowed",
                opacity: !editable ? .6 : undefined
              }}
              key={i}
            >
              {getLevelDiv(p.oldValue ?? 0, i, { hover: undefined, checked: i == (hover ?? p.ctx.value ?? 0) })}
            </button>
          );
        })}
      </div>
      </div>}
    </FormGroup>
  );
}

function getLevel(e: React.MouseEvent<HTMLSpanElement>, skill: SkillEntity): number {
  const rect = e.currentTarget.getBoundingClientRect();

  var ratio = (e.clientX - rect.left) / rect.width;

  var levelDecimal = ratio * skill.numLevels;

  var result = Math.ceil(levelDecimal);

  return result;
}

const c = {
  Blue: "#235fe0",
  DarkBlue: "#0336a3",
  Gray: "#ddd",
  LightBlue: "#c7dcf6",
  Purple: "#a361df",
  Green: "#10ae7a"
};



function getLevelDiv(selected: number, i: number, opts: { hover?: boolean; checked?: boolean, userValue?: number, isOther?: boolean }) {

  const color = opts.userValue == undefined ?
    (i <= selected ? (opts.hover ? c.DarkBlue : opts.isOther ? c.Green : c.Blue) : c.Gray) :
    i <= selected ? (i <= opts.userValue ? c.Blue : c.LightBlue) :
      i <= opts.userValue ? c.Purple : c.Gray;

  return (
    <div className="level-step"
      key={i}
      style={{
        backgroundColor: color,
      }}>
      {opts.checked != null && <div className="level-step-check"
        key={i}
        style={{
          backgroundColor: opts.checked ? "black" : "white",
        }}>
      </div>}
    </div>
  );
}


export const skillsPromiseCache: Map<string, Promise<SkillEntity>> = new Map<string, Promise<SkillEntity>>();

function useSkill(liteOrName: SkillEntity | Lite<SkillEntity> | string | undefined): SkillEntity | undefined | null {

  return useAPI(() => {

    if (liteOrName == undefined)
      return null;

    if (SkillEntity.isInstance(liteOrName))
      return liteOrName;

    const name = SkillEntity.isLite(liteOrName) ? (liteOrName.model as SkillLiteModel).name : liteOrName

    var promise = skillsPromiseCache.get(name);

    if (promise != null)
      return promise;

    promise = Finder.fetchEntities({
      queryName: SkillEntity.typeName,
      filterOptions: [{
        token: SkillEntity.token(a => a.name),
        value: name
      }]
    }).then(a => a.single() as SkillEntity);

    skillsPromiseCache.set(name, promise);

    return promise;


  }, [liteOrName]);
}

export function getSkillName(liteOrName: Lite<SkillEntity> | string): string {
  return typeof liteOrName == "string" ? liteOrName : getToString(liteOrName);
}

export function SkillLevelMaster(p: {
  value: number | null,
  token: QueryToken,
  skill: Lite<SkillEntity> | string | undefined,
  step: Lite<CareerPathStepEntity> | undefined,
  practice: Lite<PracticeEntity> | null,
  refresh: () => void,
}): React.JSX.Element | string {

  const pr = React.useMemo(() => PropertyRoute.parseFull(p.token.propertyRoute!), [p.token.propertyRoute]);

  const skill = useSkill(p.skill);

  const readonly = p.step == null || p.skill == null || getTypeInfo(p.step.EntityType).maxTypeAllowed != "Write" && pr.member?.maxPropertyAllowed != "Write";

  return skill === undefined ? "…" :
    skill === null ? <span>{p.value}</span> :
      <SkillLevelEdit level={p.value} readOnly={readonly} skill={skill} practice={p.practice} onChange={async deg => {
        const step = await Navigator.API.fetch(p.step!);
        let elem = step.skillLevels.firstOrNull(a => is(a.element.skill, skill));
        if (deg != null) {
          if (elem) {
            elem.element.level = deg;
            elem.element.modified = true;
          } else {
            elem = newMListElement(SkillLevelEmbedded.New({ skill: skill!, level: deg! }));
            step.skillLevels.push(elem);
            step.modified = true;
          }
        } else {
          if (elem != null) {
            step.skillLevels.remove(elem);
            step.modified = true;
          }
        }

        await Operations.API.executeEntity(step, CareerPathStepOperation.Save);

        Operations.notifySuccess();
        p.refresh();
      }} />;
}

export function SkillLevelUserSide(p: {
  level: number | null,
  pr: PropertyRoute,
  forceReadOnly?: boolean,
  skill: Lite<SkillEntity> | undefined,
  userSkill: Lite<UserSkillEntity> | undefined,
  user: Lite<UserEntity> | undefined,
  refresh: () => void,
}): React.JSX.Element | string {
  const skill = useSkill(p.skill);

  const practice = getPractice(p.user);

  const readonly = p.forceReadOnly || p.pr.member!.maxPropertyAllowed != "Write";

  return skill === undefined ? "…" :
    skill === null ? <span>{p.level}</span> :
      <SkillLevelEdit level={p.level} readOnly={readonly} skill={skill} practice={practice} onChange={async level => {

        if (p.userSkill == null)
          throw new Error("No User Skill found");

        const us = await Navigator.API.fetch(p.userSkill);
        const fieldName = p.pr.member?.name.firstLower() as keyof UserSkillEntity;
        if (fieldName == "skillLevelFromTalent") {
          us.skillLevelFromTalent = level;
          us.talentAnswered = true;
        } else if (fieldName == "skillLevelFromPrincipal") {
          us.skillLevelFromPrincipal = level;
          us.principalAnswered = true;
        } else if (fieldName == "newSkillLevel") {
          us.newSkillLevel = level;
        } else if (fieldName == "skillLevel") {
          us.skillLevel = level;
        }
        us.modified = true;

        await Operations.API.executeEntity(us, UserSkillOperation.Save);

        Operations.notifySuccess();
        p.refresh();
      }} />;
}

export function getLevelValue(userSkill: Lite<UserSkillEntity> | undefined): number | "not-allowed" | null {
  var model = userSkill?.model as string | undefined;

  if (model == null)
    return null;

  var valueStr = model.tryAfterLast(": ");
  if (!valueStr)
    return "not-allowed";

  return parseInt(valueStr);
}


export function SkillLevelUser(p: {
  skill: Lite<SkillEntity> | string | undefined,
  userSkill: Lite<UserSkillEntity> | null,
  user: Lite<UserEntity> | undefined,
  practice: Lite<PracticeEntity> | null,
  refresh: () => void,
}): React.JSX.Element | string | null {

  const viewable = Navigator.isViewable(UserSkillEntity);

  const skill = useSkill(p.skill);

  if (p.userSkill == null) {

    if (p.user && p.skill && Navigator.isCreable(UserSkillEntity, { isSearch: true })) {
      return (
        <a href="#" className={classes("level-link", "skill-shy")} onClick={async e => {
          e.preventDefault();

          await Navigator.view(UserSkillEntity.New({
            user: p.user!,
            skill: skill!,
          }));

          p.refresh();
        }}>
          <FontAwesomeIcon className="me-1" icon="plus" />
          {EntityControlMessage.Create.niceToString()}
        </a>
      );
    }
    else
      return null;
  } else {

    if (skill == null)
      return "…";

    var level = getLevelValue(p.userSkill);

    if (level == "not-allowed")
      return (
        <a href="#" className={classes("level-link")} onClick={async e => {
          e.preventDefault();

          await Navigator.view(p.userSkill!);

          p.refresh();
        }}>
          <FontAwesomeIcon className="me-1" icon="arrow-right" />
          {EntityControlMessage.View.niceToString()}
        </a>
      );


    var starts = level == null ? <SkillLevel level={level ?? 0} skill={skill} /> :
      <OverlayTrigger
        overlay={<Tooltip className="skill-tooltip">
          <p className="lead">{getToString(skill)} (Level {level}):</p>
          {getKeywordsMarkdown(skill, level, p.practice)}
        </Tooltip>}>
        <span>
          <SkillLevel level={level ?? 0} skill={skill} />
        </span>
      </OverlayTrigger>;

    if (!viewable)
      return starts;

    return (
      <a href="#" className={classes("sf-pointer", viewable ? "disabled" : undefined)} onClick={async e => {
        e.preventDefault();
        await Navigator.view(p.userSkill!);

        p.refresh();
      }}>
        {starts}
      </a>
    );
  }
}

export function SkillLevelEdit(p: {
  level: number | null,
  readOnly: boolean,
  skill: SkillEntity,
  practice: Lite<PracticeEntity> | null,
  mandatory?: boolean,
  onChange: (newValue: number | null) => void
}): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !p.readOnly;

  var level = hover ?? p.level ?? 0;

  var stars = <span className={classes("level-rating")}>
    {Array.range(1, p.skill.numLevels + 1).map(i => {
      return (
        <React.Fragment key={i}>
          <button
            onMouseLeave={e => { if (editable) { setHover(null); } }}
            onMouseMove={e => { if (editable) { setHover(i); } }}
            onClick={e => { if (editable) { p.onChange(i == p.level ? null : i); } }}
            style={{
              cursor: editable ? "pointer" : "not-allowed",
              opacity: p.level == null ? .6 : undefined
            }}
          >
            {getLevelDiv(level, i, { hover: hover == i })}
          </button>
        </React.Fragment>
      );
    })}
  </span>;

  return (
    <OverlayTrigger
      overlay={
        <Tooltip className="skill-tooltip">
          <p className="lead">{getToString(p.skill)} {(hover ?? p.level) != null && <span>(Level {hover ?? p.level})</span>}:</p>
          {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
            getKeywordsMarkdown(p.skill, hover ?? p.level ?? 0, p.practice)}
        </Tooltip>}>
      <span style={{ display: "inline-flex" }} className={p.mandatory && !p.level ? "sf-mandatory" : undefined}>
        {stars}
      </span>
    </OverlayTrigger>
  );
}


export function SkillLevelAgreement(p: {
  userLevel: number | null
  planningLevel: number | null,
  readOnly: boolean,
  skill: SkillEntity,
  practice: Lite<PracticeEntity> | null,
  mandatory?: boolean,
  onChange: (newAgreementLevel: number | null) => void
}): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !p.readOnly;

  var stars = <span className={classes("level-rating")}>
    {Array.range(1, p.skill.numLevels + 1).map(i => {
      return (
        <React.Fragment key={i}>
          <button
            onMouseLeave={e => { if (editable) { setHover(null); } }}
            onMouseMove={e => { if (editable) { setHover(i); } }}
            onClick={e => { if (editable) { p.onChange(i); } }}
            style={{
              cursor: editable ? "pointer" : "not-allowed",
              backgroundColor: "transparent",
            }}
          >
            {getLevelDiv(p.userLevel ?? 0, i, { hover: hover == i, checked: p.planningLevel == i })}
          </button>
        </React.Fragment>
      );
    })}
  </span>;

  return (
    <OverlayTrigger
      overlay={
        <Tooltip className="skill-tooltip">
          <p className="lead">{getToString(p.skill)} {hover != null && <span>(Level {hover})</span>}:</p>
          {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
            getKeywordsMarkdown(p.skill, hover ?? 0, p.practice)}
        </Tooltip>}>
      <span style={{ display: "inline-flex" }} className={p.mandatory && !p.planningLevel ? "sf-mandatory" : undefined}>
        {stars}
      </span>
    </OverlayTrigger>
  );
}

export function getPractice(practiceOrUser: Lite<PracticeEntity> | Lite<UserEntity> | null | undefined): Lite<PracticeEntity> | null {
  if (PracticeEntity.isLite(practiceOrUser))
    return practiceOrUser;

  if (UserEntity.isLite(practiceOrUser)) {
    if (UserLiteModel.isInstance(practiceOrUser.model) && practiceOrUser.model.photoSuffix)
      return newLite(PracticeEntity, parseInt(practiceOrUser.model.photoSuffix!), undefined);
  }

  return null;
}


export function SkillLevelTooltip3Way(p: {
  userSkill: UserSkillEntity,
  practiceOrUser: Lite<PracticeEntity> | Lite<UserEntity> | null,
}): React.JSX.Element {

  var skill = p.userSkill.skill;
  var practice = getPractice(p.practiceOrUser);


  const [state, setState] = React.useState<"Talent" | "Principal" | undefined>(undefined)

  const level = state == "Principal" ? p.userSkill.skillLevelFromPrincipal :
    state == "Talent" ? p.userSkill.skillLevelFromTalent :
      p.userSkill.skillLevel;


  return (
    <OverlayTrigger overlay={
      <Tooltip className="skill-tooltip">
        {skill === undefined ? JavascriptMessage.loading.niceToString() :
          <div className="d-flex flex-row">{
            <div>
              <p className="lead">{getToString(skill)}{level != null && <small> (Level {level}{state && (" " + state)})</small>}:</p>
              {level ? getKeywordsMarkdown(skill!, level, practice) : "Not set" }
            </div>
          }
          </div>
        }
      </Tooltip>}>
      <div className={classes("level-rating")}>
        {Array.range(1, skill.numLevels + 1).map(i => <div key={i} className="d-flex">
          {i == p.userSkill.skillLevelFromTalent && <div className='level-rating-up' onMouseEnter={() => setState("Talent")} onMouseLeave={() => setState(undefined)}><FontAwesomeIcon icon="caret-down" /></div>}
          {getLevelDiv(p.userSkill.skillLevel ?? 0, i, {})}
          {i == p.userSkill.skillLevelFromPrincipal && <div className='level-rating-down' onMouseEnter={() => setState("Principal")} onMouseLeave={() => setState(undefined)}><FontAwesomeIcon icon="caret-up" /></div>}
        </div>
        )}
      </div>
    </OverlayTrigger>
  );

}


export function SkillLevelTooltip(p: {
  level: number,
  skill: SkillEntity | Lite<SkillEntity> | undefined,
  practiceOrUser: Lite<PracticeEntity> | Lite<UserEntity> | null,
  userLevel?: number,
  iconNormal?: IconProp,
  isOther?: boolean,
}): React.JSX.Element {

  var skill = useSkill(p.skill);
  var practice = getPractice(p.practiceOrUser);

  if (!skill)
    return <span>{p.level}</span>;

  return (
    <OverlayTrigger overlay={
      <Tooltip className="skill-tooltip">
        {skill === undefined ? JavascriptMessage.loading.niceToString() :
          <div className="d-flex flex-row">{
            [p.userLevel, p.level].notNull().distinctBy(a => a).orderBy(a => a)
              .map(level =>
                <div>
                  <p className="lead">
                    {p.userLevel == level && <FontAwesomeIcon icon="user" className="me-2" />}
                    {p.level == level && p.userLevel != null && <FontAwesomeIcon icon={p.iconNormal!}  className="me-2" />}
                    {getToString(p.skill)} (Level {level}):</p>
                  {getKeywordsMarkdown(skill!, level, practice)}
                </div>
              )
          }
          </div>
        }
      </Tooltip>}>
      <div>
        <SkillLevel level={p.level} skill={skill} userLevel={p.userLevel} isOther={p.isOther} />
      </div>
    </OverlayTrigger>
  );

}

export function SkillLevel(p: { level: number, skill: SkillEntity, userLevel?: number, isOther?: boolean }): React.JSX.Element {

  return (
    <span className={classes("level-rating")}>
      {Array.range(1, p.skill.numLevels + 1).map(i => <span key={i}>
        {getLevelDiv(p.level, i, { userValue: p.userLevel, isOther: p.isOther })}
      </span>
      )}
    </span>
  );
}


export function getKeywordsMarkdown(skill: SkillEntity, skillLevel: number, practice: Lite<PracticeEntity> | null): React.ReactElement {

  if (skillLevel <= 0 && skillLevel > skill.numLevels)
    return <div className="text-danger">invalid skill level!</div>;

  var description = skill.levelDescriptions.singleOrNull(a => a.element.level == skillLevel && a.element.practice == null)?.element.description ?? null;

  if (description == null)
    return <div className="text-warning">description not set</div>;

  var hint = practice && (skill.levelDescriptions.singleOrNull(a => a.element.level == skillLevel && is(a.element.practice, practice))?.element.description ?? null);

  return (
    <div>
      <Markdown>{description}</Markdown>
      {hint && <i className="form-text">For {getToString(practice)} <Markdown>{hint}</Markdown></i>}
    </div>
  );
}
