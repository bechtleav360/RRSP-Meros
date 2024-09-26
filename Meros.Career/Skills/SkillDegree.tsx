import * as React from 'react'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FormGroup, PropertyRoute, TypeContext } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { SkillClient } from '../SkillClient';
import { CareerPathLevelEntity, CareerPathLevelOperation, PracticeEntity, SalaryLevelEntity, SalaryLevelOperation, SkillDegreeEmbedded, SkillEntity, SkillLiteModel, UserSkillEntity, UserSkillOperation } from '../Meros.Career';
import { classes } from '@framework/Globals';
import { Navigator } from '@framework/Navigator';
import { EntityControlMessage, getToString, is, JavascriptMessage, Lite, newMListElement, toLite } from '@framework/Signum.Entities';
import { QueryToken } from '@framework/FindOptions';
import { Operations } from '@framework/Operations';
import './SkillRating.css'
import { getTypeInfo } from '@framework/Reflection';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { Finder } from '@framework/Finder';
import UserSkill from './UserSkill';
import { Color, Gradient } from '@framework/Basics/Color';

export const NotSet = "- description not set -";

export function SkillDegreeLine(p: { ctx: TypeContext<number | null>, skill: SkillEntity, onChange?: () => void, strong?: boolean}): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !(p.ctx.readOnly || p.ctx.propertyRoute!.member!.isReadOnly || p.ctx.propertyRoute!.member!.propertyAllowed == "Read");

  const degree = hover ?? p.ctx.value;

  return (
    <FormGroup ctx={p.ctx} labelHtmlAttributes={{ style: { fontWeight: p.strong ? "bold" : undefined } }} helpText={degree != null && <span style={{
      marginTop: hover ? "20px" : undefined,
      display: "inline-block",
      transition: "all 0.2s ease",
      whiteSpace: "pre-wrap",
    }}>{getKeywords(p.skill, degree) || NotSet}</span>}>
      {id => <div id={id}><div 
        className={classes("degree-rating",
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
        {Array.range(1, p.skill.numDegrees + 1).map(current => {

          return (
            <button
              type="button"
              className="degree-step"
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
              {getLevelDiv(hover ?? p.ctx.value ?? 0, current, p.skill.numDegrees, hover)}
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

  var levelDecimal = ratio * skill.numDegrees;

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
    <div className="degree-step"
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

function useSkill(liteOrName: Lite<SkillEntity> | string | undefined): SkillEntity | undefined | null {

  const allSkills = useAllSkills();

  if (liteOrName == null)
    return null;

  if (allSkills == null)
    return undefined;

  const name = getSkillName(liteOrName);

  return name == null ? null : allSkills.get(name);
}

export function getSkillName(liteOrName: Lite<SkillEntity> | string): string {
  return typeof liteOrName == "string" ? liteOrName : getToString(liteOrName);
}

export function SkillDegreeMaster(p: {
  value: number | null,
  token: QueryToken,
  skill: Lite<SkillEntity> | string | undefined,
  master: Lite<SalaryLevelEntity> | Lite<CareerPathLevelEntity> | undefined,
  refresh: () => void,
}): React.JSX.Element | string {

  const pr = React.useMemo(() => PropertyRoute.parseFull(p.token.propertyRoute!), [p.token.propertyRoute]);

  const skill = useSkill(p.skill);

  const master = skill && (skill.isGeneral ?
    (SalaryLevelEntity.isLite(p.master) ? p.master : null) :
    (CareerPathLevelEntity.isLite(p.master) ? p.master : null));

  const readonly = master == null || p.skill == null || getTypeInfo(master.EntityType).maxTypeAllowed != "Write" && pr.member?.propertyAllowed != "Write";


  return skill === undefined ? "…" :
    skill === null ? <span>{p.value}</span> :
      <SkillDegreeQuery degree={p.value} readOnly={readonly} skill={skill} onChange={async deg => {
        const us = await (SalaryLevelEntity.isLite(master) ? Navigator.API.fetch(master) : Navigator.API.fetch(master!));
        let elem = us.skillDegrees.firstOrNull(a => is(a.element.skill, skill));
        if (deg != null) {
          if (elem) {
            elem.element.degree = deg;
            elem.element.modified = true;
          } else {
            elem = newMListElement(SkillDegreeEmbedded.New({ skill: skill!, degree: deg! }));
            us.skillDegrees.push(elem);
            us.modified = true;
          }
        } else {
          if (elem != null) {
            us.skillDegrees.remove(elem);
            us.modified = true;
          }
        }

        if (SalaryLevelEntity.isInstance(us)) {
          await Operations.API.executeEntity(us, SalaryLevelOperation.Save);
        } else {
          await Operations.API.executeEntity(us, CareerPathLevelOperation.Save);
        }

        Operations.notifySuccess();
        p.refresh();
      }} />;
}

export function getRatingValue(userSkill: Lite<UserSkillEntity> | undefined): number | null {
  var valueStr = (userSkill?.model as string | undefined)?.afterLast(":");
  return valueStr?.trim() ? parseInt(valueStr) : null;
}

export function SkillDegreeUser(p: {
  skill: Lite<SkillEntity> | string | undefined,
  userSkill: Lite<UserSkillEntity> | null,
  user: Lite<UserEntity> | undefined,
  refresh: () => void,
}): React.JSX.Element | string | null {

  const viewable = Navigator.isViewable(UserSkillEntity);

  const skill = useSkill(p.skill);

  if (p.userSkill == null) {

    if (p.user && p.skill && Navigator.isCreable(UserSkillEntity, { isSearch: true })) {
      return (
        <a href="#" className={classes("degree-link", "skill-shy")} onClick={async e => {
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

    var value = getRatingValue(p.userSkill);

    if (skill == null)
      return "…";

    var starts = value == null ? <SkillDegree degree={value ?? 0} skill={skill} /> :
      <OverlayTrigger
        overlay={<Tooltip style={{ "--bs-tooltip-max-width": "unset" } as any}><pre>{getKeywords(skill, value) ?? NotSet}</pre></Tooltip>}>
        <span>
          <SkillDegree degree={value ?? 0} skill={skill} />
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

export function SkillDegreeQuery(p: { degree: number | null, readOnly: boolean, skill: SkillEntity, mandatory?: boolean, onChange: (newValue: number | null) => void }): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !p.readOnly;

  var degree = hover ?? p.degree ?? 0;

  var stars = <span className={classes("degree-rating")}
    onMouseLeave={e => { if (editable) { setHover(null); } }}
    onMouseMove={e => { if (editable) { setHover(getLevel(e, p.skill)); } }}
    onClick={e => {
      if (editable) {
        var finalValue = getLevel(e, p.skill);
        console.log(finalValue);

        p.onChange(finalValue == p.degree ? null : finalValue);
      }
    }}
  >
    {Array.range(1, p.skill.numDegrees + 1).map(current => {
      var isOn = current <= (hover ?? p.degree ?? 0);
      return (
        <button
          key={current}
          type="button"
          className="degree-step"
          style={{
            cursor: editable ? "pointer" : "not-allowed",
            border: "none",
            outline: "none",
            padding: "0px",
            backgroundColor: "transparent",
            opacity: p.degree == null ? .6 : undefined
          }}
        >
          {getLevelDiv(degree, current, p.skill.numDegrees, hover)}
        </button>
      );
    })}
  </span>;

  if (p.skill === null)
    return stars;

  return (
    <OverlayTrigger overlay={
      <Tooltip style={{ "--bs-tooltip-max-width": "unset" } as any}>
        {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
          <pre>{getKeywords(p.skill, hover ?? p.degree ?? 0) ?? NotSet}</pre>}
      </Tooltip>}>
      <span style={{ display: "inline-flex" }} className={p.mandatory && !p.degree ? "sf-mandatory" : undefined}>
        {stars}
      </span>
    </OverlayTrigger>
  );
}

export function SkillDegreeTooltip(p: { degree: number, skill: Lite<SkillEntity> | undefined, userDegree?: number }): React.JSX.Element {

  var skill = useSkill(p.skill);

  if (!skill)
    return <span>{p.degree}</span>;

  return (
    <OverlayTrigger overlay={
      <Tooltip style={{ "--bs-tooltip-max-width": "unset" } as any}>
        {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
          <pre>{getKeywords(skill, p.degree) || NotSet}</pre>}
      </Tooltip>}>
      <div>
        <SkillDegree degree={p.degree} skill={skill} userDegree={p.userDegree} />
      </div>
    </OverlayTrigger>
  );

}

export function SkillDegree(p: { degree: number, skill: SkillEntity, userDegree? : number }): React.JSX.Element {
  
  return (
    <span className={classes("degree-rating")}>
      {Array.range(1, p.skill.numDegrees + 1).map(i => <span key={i} className='degree-rating'>
        {p.userDegree == 0 && i == 1 && <div className="user-degree" />}
        {getLevelDiv(p.degree, i, p.skill.numDegrees, null)}
        {p.userDegree == i && <div className="user-degree" />}
      </span>
      )}
    </span>
  );
}


export function getKeywords(skill: SkillEntity, skillDegree: number): string | null {

  if (skillDegree <= 0 && skillDegree > skill.numDegrees)
    return "invalid skill degree!";

  return skill.degreeDescriptions.singleOrNull(a => a.element.degree == skillDegree && a.element.practice == null)?.element.description ?? null;
}

export function getHelpText(skill: SkillEntity, skillDegree: number, practice: Lite<PracticeEntity>): string | null {

  if (skillDegree <= 0 && skillDegree > skill.numDegrees)
    return "invalid skill degree!";

  return skill.degreeDescriptions.singleOrNull(a => a.element.degree == skillDegree && is(a.element.practice, practice))?.element.description ?? null;
}

