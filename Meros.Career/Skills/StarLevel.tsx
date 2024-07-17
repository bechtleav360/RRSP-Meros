import * as React from 'react'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FormGroup, PropertyRoute, TypeContext } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { SkillClient } from '../SkillClient';
import { CareerPathLevelEntity, CareerPathLevelOperation, SalaryLevelEntity, SalaryLevelOperation, SkillEntity, SkillLevelEmbedded, SkillLiteModel, UserSkillEntity, UserSkillOperation } from '../Meros.Career';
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
      {id => <div id={id} className={classes("star-rating", p.ctx.value == null && p.ctx.propertyRoute?.member?.required && "sf-mandatory", p.skill.allowsHalfStar ? "star-big" : undefined)}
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
              onClick={e => {
                if (editable) {
                  var finalValue = star + getDelta(e, p.skill);
                  p.ctx.value = p.ctx.value == finalValue ? null : finalValue;
                  forceUpdate();
                  p.onChange?.();
                }
              }}
              onMouseEnter={e => editable && setHover(star + getDelta(e, p.skill))}
              onMouseMove={e => p.skill.allowsHalfStar && editable && setHover(star + getDelta(e, p.skill))}>
              {getStarIcon(hover ?? p.ctx.value ?? 0, star, color)}
            </button>
          );
        })}
      </div>}
    </FormGroup>
  );
}

function getDelta(e: React.MouseEvent<HTMLButtonElement>, skill: SkillEntity): number {

  if (!skill.allowsHalfStar)
    return 0;

  const rect = e.currentTarget.getBoundingClientRect();

  console.log(e.clientX - rect.left)

  if (e.clientX < (rect.left + rect.width / 2)) {
    return -0.5
  } else {
    return 0;
  }
}

function getStarIcon(level: number, star: number, color: string | undefined) {
  if (star <= level)
    return <FontAwesomeIcon key={star} className="fa-fw" icon={["fas", "star"]} color={color} />;

  if (star == level + .5)
    return (
      <span className="fa-layers fa-fw" key={star}>
        <FontAwesomeIcon icon={"star"} color="gray" />
        <FontAwesomeIcon icon={["fas", "star-half"]} color={color} />
      </span>
    );


  return <FontAwesomeIcon key={star} className="fa-fw" icon={"star"} color="gray" />;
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

  const master = skill && skill.group.isGeneral ?
    (SalaryLevelEntity.isLite(p.master) ? p.master : null) :
    (CareerPathLevelEntity.isLite(p.master) ? p.master : null)

  const readonly = master == null || p.skill == null || getTypeInfo(master.EntityType).maxTypeAllowed != "Write" && pr.member?.propertyAllowed != "Write";


  return skill === undefined ? "…" :
    skill === null ? <span>{p.value}</span> :
      < StarLevelQuery level={p.value} readOnly={readonly} skill={skill} onChange={async lev => {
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

  var stars = <span className={classes("star-rating", p.skill.allowsHalfStar && "star-big")} onMouseLeave={() => { editable && setHover(null) }}>
    {Array.range(1, p.skill.numLevels + 1).map(star => {
      var isOn = star <= (hover ?? p.level ?? 0);
      return (
        <button
          type="button"
          style={{
            cursor: editable ? "pointer" : "not-allowed",
            border: "none",
            outline: "none",
            padding: "0px",
            backgroundColor: "transparent",
            opacity: p.level == null ? .6 : undefined
          }}
          key={star}
          onClick={e => {
            if (editable) {
              var finalValue = star + getDelta(e, p.skill)

              p.onChange(finalValue == p.level ? null : finalValue);
            }
          }}
          onMouseEnter={e => { editable && setHover(star + getDelta(e, p.skill)) }}
          onMouseMove={e => { p.skill.allowsHalfStar && editable && setHover(star + getDelta(e, p.skill)) }}
        >
          {getStarIcon(level, star, color)}
        </button>
      );
    })}
  </span>;

  if (p.skill === null)
    return stars;

  return (
    <OverlayTrigger delay={1000} overlay={
      <Tooltip style={{ "--bs-tooltip-max-width": "unset" } as any}>
        {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
          <pre>{getKeywords(p.skill, hover ?? p.level ?? 0) ?? "- not set -"}</pre>}

      </Tooltip>}>
      <div>
        {stars}
      </div>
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
      <StarLevelRating level={p.level} skill={skill} />
    </OverlayTrigger>
  );

}

export function StarLevelRating(p: { level: number, skill: SkillEntity }): React.JSX.Element {
  if (isNaN(p.level))
    return <span className="text-danger">ERROR</span>

  const color = SkillClient.skillLevelColor(p.level, p.skill) /*orange*/;
  return (
    <span className={classes("star-rating", p.skill.allowsHalfStar && "star-big")}>
      {Array.range(1, p.skill.numLevels + 1).map(i => getStarIcon(p.level, i, color))}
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
