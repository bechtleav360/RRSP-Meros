import * as React from 'react'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FormGroup, PropertyRoute, TypeContext } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { SkillClient } from '../SkillClient';
import { CareerPathLevelEntity, CareerPathLevelOperation, SalaryLevelEntity, SalaryLevelOperation, SkillEntity, SkillGroupLiteModel, SkillLevelEmbedded, SkillLiteModel, UserSkillEntity, UserSkillOperation } from '../Meros.Career';
import { classes } from '@framework/Globals';
import { Navigator } from '@framework/Navigator';
import { EntityControlMessage, is, JavascriptMessage, Lite, newMListElement, toLite } from '@framework/Signum.Entities';
import { QueryToken } from '@framework/FindOptions';
import { Operations } from '@framework/Operations';
import './SkillRating.css'
import { getTypeInfo } from '@framework/Reflection';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { Finder } from '@framework/Finder';
import UserSkill from './UserSkill';
import SalaryLevel from '../Career/SalaryLevel';

export function StarLevelLine(p: { ctx: TypeContext<number | null>, skill: SkillEntity, onChange?: () => void }): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !(p.ctx.readOnly || p.ctx.propertyRoute!.member!.isReadOnly || p.ctx.propertyRoute!.member!.propertyAllowed == "Read");

  const level = hover ?? p.ctx.value;
  const color = level != null ? SkillClient.skillLevelColor(level, p.skill) : undefined;

  return (
    <FormGroup ctx={p.ctx} helpText={level != null && <span style={{
      marginTop: hover ? "20px" : undefined,
      display: "inline-block",
      transition: "all 0.2s ease",
      whiteSpace: "pre-wrap",
    }}>{getKeywords(p.skill, level) || "- not set -"}</span>}>
      {id => <div id={id}><span
        className={classes("star-rating",
          p.ctx.value == null && p.ctx.propertyRoute?.member?.required && "sf-mandatory",
          p.skill.allowsHalfStar ? "star-big" : undefined,
          p.ctx.error ? "sf-error" : undefined
        )}
        onClick={e => {
          if (editable) {
            var finalValue = getStarts(e, p.skill);
            p.ctx.value = p.ctx.value == finalValue ? null : finalValue;
            forceUpdate();
            p.onChange?.();
          }
        }}
        onMouseOver={e => editable && setHover(getStarts(e, p.skill))}
        onMouseLeave={() => editable && setHover(null)}>
        {Array.range(1, p.skill.numLevels + 1).map(star => {

          return (
            <button
              type="button"
              style={{
                cursor: editable ? "pointer" : "not-allowed",
                border: "none",
                outline: "none",
                padding: "0px",
                backgroundColor: "transparent",
                opacity: p.ctx.value == null ? .6 : undefined
              }}
              key={star}
            >
              {getStarIcon(hover ?? p.ctx.value ?? 0, star, color, hover, p.skill.allowsHalfStar)}
            </button>
          );
        })}
      </span>
      </div>}
    </FormGroup>
  );
}

function getStarts(e: React.MouseEvent<HTMLSpanElement>, skill: SkillEntity): number {
  const rect = e.currentTarget.getBoundingClientRect();

  var subStep = (skill.allowsHalfStar ? 2 : 1);

  var ratio = (e.clientX - rect.left) / rect.width;

  var starsDecimal = ratio * skill.numLevels * subStep;

  var result = Math.ceil(starsDecimal) / subStep;

  console.log(`${ratio}\t${starsDecimal}\t${result}`);

  return result;
}

function getStarIcon(level: number, star: number, color: string | undefined, hover: number | null, allowsHalfStar: boolean) {
  //https://stackoverflow.com/questions/31775182/react-event-onmouseleave-not-triggered-when-moving-cursor-fast
  const gray = hover == null ? "#bbb" : "#888";

  if (!allowsHalfStar) {
    return (
      <span className="fa-layers fa-fw" key={star}>
        <FontAwesomeIcon icon={"star"} color={gray} style={{ opacity: level < star ? 1 : 0 }} />
        <FontAwesomeIcon icon={["fas", "star"]} color={color} style={{ opacity: star <= level ? 1 : 0 }} />
      </span>
    );
  }
  else {
    return (
      <span className="fa-layers fa-fw" key={star}>
        <FontAwesomeIcon icon={"star"} color={gray} style={{ opacity: level < star ? 1 : 0 }} />
        <FontAwesomeIcon icon={["fas", "star-half"]} color={color} opacity={star == level + .5 ? 1 : 0} />
        <FontAwesomeIcon icon={["fas", "star"]} color={color} style={{ opacity: star <= level ? 1 : 0 }} />
      </span>
    );

  }

}

let allSkillsPromise: Promise<Map<string, SkillEntity>> | undefined;

export function useAllSkills(): Map<string, SkillEntity> | undefined {
  const [allSkills, reload] = useAPIWithReload(() => allSkillsPromise ??= Navigator.API.fetchAll(SkillEntity).then(list => list.toMap(a => a.name)), []);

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

  const name = typeof liteOrName == "string" ? liteOrName :
    SkillEntity.isLite(liteOrName) ? (SkillLiteModel.isInstance(liteOrName.model) ? liteOrName.model.name :
      typeof liteOrName.model == "string" ? liteOrName.model : null) :
      null;

  return name == null ? null : allSkills.get(name);
}

export function StarLevelMaster(p: {
  value: number | null,
  token: QueryToken,
  skill: Lite<SkillEntity> | string | undefined,
  master: Lite<SalaryLevelEntity> | Lite<CareerPathLevelEntity> | undefined,
  refresh: () => void,
}): React.JSX.Element | string {

  const pr = React.useMemo(() => PropertyRoute.parseFull(p.token.propertyRoute!), [p.token.propertyRoute]);

  const skill = useSkill(p.skill);

  const master = skill && ((skill.group.model as SkillGroupLiteModel).isGeneral ?
    (SalaryLevelEntity.isLite(p.master) ? p.master : null) :
    (CareerPathLevelEntity.isLite(p.master) ? p.master : null));

  const readonly = master == null || p.skill == null || getTypeInfo(master.EntityType).maxTypeAllowed != "Write" && pr.member?.propertyAllowed != "Write";


  return skill === undefined ? "…" :
    skill === null ? <span>{p.value}</span> :
      <StarLevelQuery level={p.value} readOnly={readonly} skill={skill} onChange={async lev => {
        const us = await (SalaryLevelEntity.isLite(master) ? Navigator.API.fetch(master) : Navigator.API.fetch(master!));
        let elem = us.skillLevels.firstOrNull(a => is(a.element.skill, skill));
        if (lev != null) {
          if (elem) {
            elem.element.level = lev;
            elem.element.modified = true;
          } else {
            elem = newMListElement(SkillLevelEmbedded.New({ skill: skill!, level: lev! }));
            us.skillLevels.push(elem);
            us.modified = true;
          }
        } else {
          if (elem != null) {
            us.skillLevels.remove(elem);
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

export function StarLevelUser(p: {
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

    var value = getRatingValue(p.userSkill);

    if (skill == null)
      return "…";

    var starts = value == null ? <StarLevelRating level={value ?? 0} skill={skill} /> :
      <OverlayTrigger
        overlay={<Tooltip style={{ "--bs-tooltip-max-width": "unset" } as any}><pre>{getKeywords(skill, value) ?? "- not set -"}</pre></Tooltip>}>
        <span>
          <StarLevelRating level={value ?? 0} skill={skill} />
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

export function StarLevelQuery(p: { level: number | null, readOnly: boolean, skill: SkillEntity, onChange: (newValue: number | null) => void }): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !p.readOnly;

  var level = hover ?? p.level ?? 0;
  const color = level == null ? undefined : SkillClient.skillLevelColor(level, p.skill) /*orange*/;

  var stars = <span className={classes("star-rating", p.skill.allowsHalfStar && "star-big")}
    onMouseLeave={e => { if (editable) { setHover(null); } }}
    onMouseMove={e => { if (editable) { setHover(getStarts(e, p.skill)); } }}
    onClick={e => {
      if (editable) {
        var finalValue = getStarts(e, p.skill);
        console.log(finalValue);

        p.onChange(finalValue == p.level ? null : finalValue);
      }
    }}
  >
    {Array.range(1, p.skill.numLevels + 1).map(star => {
      var isOn = star <= (hover ?? p.level ?? 0);
      return (
        <button
          key={star}
          type="button"
          style={{
            cursor: editable ? "pointer" : "not-allowed",
            border: "none",
            outline: "none",
            padding: "0px",
            backgroundColor: "transparent",
            opacity: p.level == null ? .6 : undefined
          }}
        >
          {getStarIcon(level, star, color, hover, p.skill.allowsHalfStar)}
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
          <pre>{getKeywords(p.skill, hover ?? p.level ?? 0) ?? "- not set -"}</pre>}
      </Tooltip>}>
      <span>
        {stars}
      </span>
    </OverlayTrigger>
  );
}

export function SkillLevelRating(p: { level: number, skill: Lite<SkillEntity> | undefined }): React.JSX.Element {

  var skill = useSkill(p.skill);

  if (!skill)
    return <span>{p.level}</span>;

  return (
    <OverlayTrigger overlay={
      <Tooltip style={{ "--bs-tooltip-max-width": "unset" } as any}>
        {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
          <pre>{getKeywords(skill, p.level) || "- not set -"}</pre>}
      </Tooltip>}>
      <div>
        <StarLevelRating level={p.level} skill={skill} />
      </div>
    </OverlayTrigger>
  );

}

export function StarLevelRating(p: { level: number, skill: SkillEntity }): React.JSX.Element {

  const color = SkillClient.skillLevelColor(p.level, p.skill) /*orange*/;
  return (
    <span className={classes("star-rating", p.skill.allowsHalfStar && "star-big")}>
      {Array.range(1, p.skill.numLevels + 1).map(i => getStarIcon(p.level, i, color, null, p.skill.allowsHalfStar))}
    </span>
  );
}


function getKeywords(skill: SkillEntity, skillLevel: number) {
  switch (Math.ceil(skillLevel)) {
    case 1: return skill.skillLevel1;
    case 2: return skill.skillLevel2;
    case 3: return skill.skillLevel3;
    case 4: return skill.skillLevel4;
    case 5: return skill.skillLevel5;
    case 6: return skill.skillLevel6;
    case 7: return skill.skillLevel7;
    default: return null;
  }
}

