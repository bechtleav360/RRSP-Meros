import * as React from 'react'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FormGroup, PropertyRoute, TypeContext } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { SkillClient } from '../SkillClient';
import { PositionEntity, PositionOperation, SalaryRangeEntity, SalaryRangeOperation, SkillEntity, SkillLevelEmbedded, SkillLiteModel, UserSkillEntity, UserSkillOperation } from '../Meros.Career';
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

export function StarLevelLine(p: { ctx: TypeContext<number | null>, skillEntity: SkillEntity | undefined, onChange?: ()=> void }): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !(p.ctx.readOnly || p.ctx.propertyRoute!.member!.isReadOnly || p.ctx.propertyRoute!.member!.propertyAllowed == "Read");

  const level = hover ?? p.ctx.value;
  const color = level != null ? SkillClient.skillLevelColor(level) : undefined;

  return (
    <FormGroup ctx={p.ctx} helpText={level != null && p.skillEntity != null && < span style={{
      marginTop: hover ? "20px" : undefined,
      display: "inline-block",
      transition: "all 0.2s ease"
    }}>{getKeywords(p.skillEntity, level) ?? "- not set -"}</span>}>
      {id => <div id={id} className={classes("star-rating", p.ctx.value == null && p.ctx.propertyRoute?.member?.required && "sf-mandatory")}>
        {Array.range(1, 6).map(star => {
          var isOn = star <= (hover ?? p.ctx.value ?? 0);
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
              onClick={() => {
                if (editable) {
                  p.ctx.value = p.ctx.value == star ? null : star;
                  forceUpdate();
                  p.onChange?.();
                }
              }}
              onMouseEnter={() => editable && setHover(star)}
              onMouseLeave={() => editable && setHover(null)}>
              <FontAwesomeIcon icon={[isOn ? "fas" : "far", "star"]} style={{ color: isOn? color: "gray" }} />
            </button>
          );
        })}
      </div>}
    </FormGroup>
  );
}

let allSkillsPromise: Promise<Map<string, SkillEntity>> | undefined;

function useSkill(liteOrName: Lite<SkillEntity> | string | undefined): SkillEntity | undefined | null {
  const [allSkills, reload] = useAPIWithReload(() => allSkillsPromise ??= Navigator.API.fetchAll(SkillEntity).then(list => list.toMap(a => a.name)), []);

  Navigator.useEntityChanged(SkillEntity, () => {
    allSkillsPromise = undefined;
    reload();
  }, []);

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
  master: Lite<SalaryRangeEntity> | Lite<PositionEntity> | undefined,
  refresh: () => void,
}): React.JSX.Element {

  const pr = React.useMemo(() => PropertyRoute.parseFull(p.token.propertyRoute!), [p.token.propertyRoute]);

  const skill = useSkill(p.skill);

  const master = skill && skill.group.isGeneral ? (SalaryRangeEntity.isLite(p.master) ? p.master : null) :
    (PositionEntity.isLite(p.master) ? p.master : null)

  const readonly = master == null || p.skill == null || getTypeInfo(master.EntityType).maxTypeAllowed != "Write" && pr.member?.propertyAllowed != "Write";


  return <StarLevelQuery level={p.value} readOnly={readonly} skill={skill} onChange={async lev => {
    const us = await (SalaryRangeEntity.isLite(master) ? Navigator.API.fetch(master) : Navigator.API.fetch(master!));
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

    if (SalaryRangeEntity.isInstance(us)) {
      await Operations.API.executeEntity(us, SalaryRangeOperation.Save);
    } else {
      await Operations.API.executeEntity(us, PositionOperation.Save);
    }

    Operations.notifySuccess();
    p.refresh();
  }} />;
}

export function getRatingValue(userSkill: Lite<UserSkillEntity> | undefined): number | null {
  var valueStr = (userSkill?.model as string | undefined)?.afterLast(":");
  return valueStr ? parseInt(valueStr) : null;
}

export function StarLevelUser(p: {
  skill: Lite<SkillEntity> | string | undefined,
  userSkill: Lite<UserSkillEntity> | null,
  user: Lite<UserEntity> | undefined,
  refresh: ()=> void,
  }): React.JSX.Element | null {
    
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

    var starts = value == null || skill == null ? <StarLevelRating level={value ?? 0} /> : 
      <OverlayTrigger overlay={
        <Tooltip>
          {skill === undefined ? JavascriptMessage.loading.niceToString() :

            (getKeywords(skill, value) ?? <small>- not set -</small>)}
        </Tooltip>}>
        <span>
          <StarLevelRating level={value ?? 0} />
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

export function StarLevelQuery(p: { level: number | null, readOnly: boolean, skill: SkillEntity | null | undefined, onChange: (newValue: number | null) => void }): React.JSX.Element {
  const [hover, setHover] = React.useState<null | number>(null);
  const forceUpdate = useForceUpdate();
  const editable = !p.readOnly;

  var level = hover ?? p.level ?? 0;
  const color = level == null ? undefined : SkillClient.skillLevelColor(level) /*orange*/;

  var stars = <span className="star-rating">
    {Array.range(1, 6).map(star => {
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
          onClick={() => {
            if (editable) {
              p.onChange(star == p.level ? null : star);
            }
          }}
          onMouseEnter={() => editable && setHover(star)}
          onMouseLeave={() => editable && setHover(null)}
        >
          <FontAwesomeIcon icon={[isOn ? "fas" : "far", "star"]} style={{ color: isOn? color: "gray" }} />
        </button>
      );
    })}
  </span>;

  if (p.skill === null)
    return stars;

  return (
    <OverlayTrigger overlay={
      <Tooltip>
        {p.skill === undefined ? JavascriptMessage.loading.niceToString() :
          (getKeywords(p.skill, hover ?? p.level ?? 0) ?? <small>- not set -</small>)}
      </Tooltip>}>
      {stars}
    </OverlayTrigger>
  );
}


export function StarLevelRating(p: { level: number }): React.JSX.Element {
  const color = SkillClient.skillLevelColor(p.level) /*orange*/;
  return (
    <span className = "star-rating">
      {Array.range(1, 6).map(i => i <= p.level ?
        <FontAwesomeIcon key={i} icon={["fas", "star"]} color={color} /> :
        <FontAwesomeIcon key={i} icon={"star"} color={"gray"} />)}
    </span>
  );
}


function getKeywords(skill: SkillEntity, skillLevel: number) {
  switch (skillLevel) {
    case 1: return skill.skillLevel1;
    case 2: return skill.skillLevel2;
    case 3: return skill.skillLevel3;
    case 4: return skill.skillLevel4;
    case 5: return skill.skillLevel5;
    default: return null;
  }
}
