import * as React from 'react'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FormGroup, PropertyRoute, TypeContext } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { SkillClient } from '../SkillClient';
import { CareerPathRangeEntity, CareerPathRangeOperation, PracticeEntity, SalaryRangeEntity, SalaryRangeOperation, SkillLevelEmbedded, SkillEntity, SkillLiteModel, UserSkillEntity, UserSkillOperation, UserSkillEvaluationOperation } from '../Meros.Career';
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

export function SkillLevelLine(p: { ctx: TypeContext<number | null>, skill: SkillEntity, practice: Lite<PracticeEntity> | null, onChange?: () => void, strong?: boolean }): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !(p.ctx.readOnly || p.ctx.propertyRoute!.member!.isReadOnly || p.ctx.propertyRoute!.member!.propertyAllowed == "Read");

  const level = hover ?? p.ctx.value;

  return (
    <FormGroup ctx={p.ctx} labelHtmlAttributes={{ style: { fontWeight: p.strong ? "bold" : undefined } }}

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
        {Array.range(1, p.skill.numLevels + 1).map(current => {

          return (
            <button
              type="button"
              className="level-step"
              style={{
                cursor: editable ? "pointer" : "not-allowed",
                border: "none",
                outline: "none",
                padding: "0px",
                backgroundColor: "transparent",
                opacity: p.ctx.value == null ? .6 : undefined
              }}
              key={current}
            >
              {getLevelDiv(hover ?? p.ctx.value ?? 0, current, p.skill.numLevels, hover)}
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

export const gradient: Gradient = new Gradient([
  { value: 0 / 7, color: Color.parse("#3286C4") },
  { value: 1 / 7, color: Color.parse("#03A9E5") },
  { value: 2 / 7, color: Color.parse("#0AAB8C") },
  { value: 3 / 7, color: Color.parse("#6CC060") },
  { value: 4 / 7, color: Color.parse("#C6CA51") },
  { value: 5 / 7, color: Color.parse("#F3A540") },
  { value: 6 / 7, color: Color.parse("#EE5A36") },
  { value: 7 / 7, color: Color.parse("#E83348") },
]);

function getLevelDiv(selected: number, current: number, total: number, hover: number | null) {
  return (
    <div className="level-step"
      key={current}
      style={{
        opacity: hover != null && hover != current ? .6 : undefined,
        backgroundColor: current <= selected ? gradient.getCachedColor((current) / total).toString() : "#ddd",
    }}>
    </div>
  );
}

let allSkillsPromise: Promise<Map<string, SkillEntity>> | undefined;

export function useAllSkills(): Map<string, SkillEntity> | undefined {
  const [allSkills, reload] = useAPIWithReload(() => allSkillsPromise ??= Navigator.API.fetchAll(SkillEntity).then(list => list.toMap(a => getToString(a))), []);

  Navigator.useEntityChanged(SkillEntity, () => {
    allSkillsPromise = undefined;
    reload();
  }, []);

  return allSkills;
}

function useSkill(liteOrName: SkillEntity | Lite<SkillEntity> | string | undefined): SkillEntity | undefined | null {

  const allSkills = useAllSkills();

  if (liteOrName == null)
    return null;

  if (SkillEntity.isInstance(liteOrName))
    return liteOrName;

  if (allSkills == null)
    return undefined;


  const name = getSkillName(liteOrName);

  return name == null ? null : allSkills.get(name);
}

export function getSkillName(liteOrName: Lite<SkillEntity> | string): string {
  return typeof liteOrName == "string" ? liteOrName : getToString(liteOrName);
}

export function SkillLevelMaster(p: {
  value: number | null,
  token: QueryToken,
  skill: Lite<SkillEntity> | string | undefined,
  master: Lite<SalaryRangeEntity> | Lite<CareerPathRangeEntity> | undefined,
  practice: Lite<PracticeEntity> | null,
  refresh: () => void,
}): React.JSX.Element | string {

  const pr = React.useMemo(() => PropertyRoute.parseFull(p.token.propertyRoute!), [p.token.propertyRoute]);

  const skill = useSkill(p.skill);

  const master = skill && (skill.isGeneral ?
    (SalaryRangeEntity.isLite(p.master) ? p.master : null) :
    (CareerPathRangeEntity.isLite(p.master) ? p.master : null));

  const readonly = master == null || p.skill == null || getTypeInfo(master.EntityType).maxTypeAllowed != "Write" && pr.member?.propertyAllowed != "Write";


  return skill === undefined ? "…" :
    skill === null ? <span>{p.value}</span> :
      <SkillLevelQuery level={p.value} readOnly={readonly} skill={skill} practice={p.practice} onChange={async deg => {
        const us = await (SalaryRangeEntity.isLite(master) ? Navigator.API.fetch(master) : Navigator.API.fetch(master!));
        let elem = us.skillLevels.firstOrNull(a => is(a.element.skill, skill));
        if (deg != null) {
          if (elem) {
            elem.element.level = deg;
            elem.element.modified = true;
          } else {
            elem = newMListElement(SkillLevelEmbedded.New({ skill: skill!, level: deg! }));
            us.skillLevels.push(elem);
            us.modified = true;
          }
        } else {
          if (elem != null) {
            us.skillLevels.remove(elem);
            us.modified = true;
          }
        }

        if (SalaryRangeEntity.isInstance(us)) {
          await Operations.API.executeEntity(us, SalaryRangeOperation.Save);
        } else {
          await Operations.API.executeEntity(us, CareerPathRangeOperation.Save);
        }

        Operations.notifySuccess();
        p.refresh();
      }} />;
}

export function SkillLevelUserSide(p: {
  level: number | null,
  pr: PropertyRoute,
  skill: Lite<SkillEntity> | undefined,
  userSkill: Lite<UserSkillEntity> | undefined,
  user: Lite<UserEntity> | undefined,
  refresh: () => void,
}): React.JSX.Element | string {
  const skill = useSkill(p.skill);

  const practice = getPractice(p.user);

  const readonly = p.pr.member!.propertyAllowed != "Write";

  return skill === undefined ? "…" :
    skill === null ? <span>{p.level}</span> :
      <SkillLevelQuery level={p.level} readOnly={readonly} skill={skill} practice={practice} onChange={async level => {

        if (p.userSkill == null)
          throw new Error("No User Skill found");

        const us = await Navigator.API.fetch(p.userSkill);
        const fieldName = p.pr.member?.name as keyof UserSkillEntity;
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

export function getLevelValue(userSkill: Lite<UserSkillEntity> | undefined): number | null {
  var valueStr = (userSkill?.model as string | undefined)?.afterLast(":");
  return valueStr?.trim() ? parseInt(valueStr) : null;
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

    var level = getLevelValue(p.userSkill);

    if (skill == null)
      return "…";

    var starts = level == null ? <SkillLevel level={level ?? 0} skill={skill} /> :
      <OverlayTrigger
        overlay={<Tooltip className="skill-tooltip">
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


export function SkillLevelQueryWithUser(p: {
  level: number | null,
  readOnly: boolean,
  skill: SkillEntity,
  practice: Lite<PracticeEntity> | null,
  mandatory?: boolean,
  onChange: (newValue: number | null) => void,
  user: Lite<UserEntity>,
  deps: React.DependencyList,
}): React.JSX.Element {

  const userLevel = Finder.useResultTableTyped({
    queryName: UserSkillEntity,
    filterOptions: [
      { token: UserSkillEntity.token(a => a.skill), value: p.skill },
      { token: UserSkillEntity.token(a => a.user), value: p.user },
    ]
  }, {
    skillLevel: UserSkillEntity.token(a => a.skillLevel)
  }, p.deps, { avoidReset: true });

  return <SkillLevelQuery level={p.level} readOnly={p.readOnly} skill={p.skill} practice={p.practice} mandatory={p.mandatory}
    onChange={p.onChange} userLevel={userLevel?.[0]?.skillLevel ?? undefined}/>;
}

export function SkillLevelQuery(p: {
  level: number | null,
  readOnly: boolean,
  skill: SkillEntity,
  practice: Lite<PracticeEntity> | null,
  mandatory?: boolean,
  onChange: (newValue: number | null) => void
  userLevel?: number,
}): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !p.readOnly;

  var level = hover ?? p.level ?? 0;

  var stars = <span className={classes("level-rating")}>
    {Array.range(1, p.skill.numLevels + 1).map(i => {
      var isOn = i <= (hover ?? p.level ?? 0);
      return (
        <React.Fragment key={i}>
          {p.userLevel == 0 && i == 1 && <div className="user-level" />}
          <button
            onMouseLeave={e => { if (editable) { setHover(null); } }}
            onMouseMove={e => { if (editable) { setHover(i); } }}
            onClick={e => { if (editable) { p.onChange(i == p.level ? null : i); } }}
            type="button"
            className="level-step"
            style={{
              cursor: editable ? "pointer" : "not-allowed",
              border: "none",
              outline: "none",
              padding: "0px",
              backgroundColor: "transparent",
              opacity: p.level == null ? .6 : undefined
            }}
          >
            {getLevelDiv(level, i, p.skill.numLevels, hover)}
          </button>
          {p.userLevel == i && <div className="user-level" />}
        </React.Fragment>
      );
    })}
  </span>;

  return (
    <OverlayTrigger
      overlay={
        <Tooltip className="skill-tooltip">
          {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
            getKeywordsMarkdown(p.skill, hover ?? p.level ?? 0, p.practice)}
      </Tooltip>}>
      <span style={{ display: "inline-flex" }} className={p.mandatory && !p.level ? "sf-mandatory" : undefined}>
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


export function SkillLevelTooltip(p: { level: number, skill: SkillEntity | Lite<SkillEntity> | undefined, practiceOrUser: Lite<PracticeEntity> | Lite<UserEntity> | null, userLevel?: number }): React.JSX.Element {

  var skill = useSkill(p.skill);
  var practice = getPractice(p.practiceOrUser);

  if (!skill)
    return <span>{p.level}</span>;

  return (
    <OverlayTrigger overlay={
      <Tooltip className="skill-tooltip">
        {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
          getKeywordsMarkdown(skill, p.level, practice)}
      </Tooltip>}>
      <div>
        <SkillLevel level={p.level} skill={skill} userLevel={p.userLevel} />
      </div>
    </OverlayTrigger>
  );

}

export function SkillLevel(p: { level: number, skill: SkillEntity, userLevel? : number }): React.JSX.Element {
  
  return (
    <span className={classes("level-rating")}>
      {Array.range(1, p.skill.numLevels + 1).map(i => <span key={i} className='level-rating'>
        {p.userLevel == 0 && i == 1 && <div className="user-level" />}
        {getLevelDiv(p.level, i, p.skill.numLevels, null)}
        {p.userLevel == i && <div className="user-level" />}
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
