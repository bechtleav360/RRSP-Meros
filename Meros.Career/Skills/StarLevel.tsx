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
import { is, JavascriptMessage, Lite, newMListElement } from '@framework/Signum.Entities';
import { QueryToken } from '@framework/FindOptions';
import { Operations } from '@framework/Operations';
import './SkillRating.css'
import { getTypeInfo } from '@framework/Reflection';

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

  var name = typeof liteOrName == "string" ? liteOrName :
    SkillEntity.isLite(liteOrName) ? (SkillLiteModel.isInstance(liteOrName.model) ? liteOrName.model.name :
      typeof liteOrName.model == "string" ? liteOrName.model : null) :
      null;

  return name == null ? null : allSkills.get(name);
}

export function StarLevelMaster(p: { value: number | null, token: QueryToken, skill: string | undefined, master: Lite<SalaryRangeEntity> | Lite<PositionEntity> | undefined }): React.JSX.Element {

  var pr = React.useMemo(() => PropertyRoute.parseFull(p.token.propertyRoute!), [p.token.propertyRoute]);

  var readonly = p.master == null || p.skill == null || getTypeInfo(p.master.EntityType).maxTypeAllowed != "Write" && pr.member?.propertyAllowed != "Write";

  var skill = useSkill(p.skill);

  const [value, setValue] = React.useState<number | null>(p.value);

  React.useEffect(() => {
    if (value != p.value)
      setValue(p.value);
  }, [p.value, p.token, p.skill]);

  return <StarLevelQuery level={value} readOnly={readonly} skill={skill} onChange={async lev => {
    var us = await (SalaryRangeEntity.isLite(p.master) ? Navigator.API.fetch(p.master) : Navigator.API.fetch(p.master!));
    var elem = us.skillLevels.firstOrNull(a => is(a.element.skill, skill));
    if (!elem) {
      elem = newMListElement(SkillLevelEmbedded.New({ skill: skill!, level: lev! }));
      us.skillLevels.push(elem);
    }

    if (SalaryRangeEntity.isInstance(us)) {
      Operations.API.executeEntity(us, SalaryRangeOperation.Save);
    } else {
      Operations.API.executeEntity(us, PositionOperation.Save);
    }

    Operations.notifySuccess();
    setValue(lev);
  }} />;
}

export function StarLevelUser(p: { value: number | null, token: QueryToken, skill: Lite<SkillEntity> | undefined, userSkill: Lite<UserSkillEntity> | undefined }): React.JSX.Element {

  var pr = React.useMemo(() => PropertyRoute.parseFull(p.token.propertyRoute!), [p.token.propertyRoute]);

  var readonly = p.userSkill == null || UserSkillEntity.typeInfo().maxTypeAllowed != "Write" && pr.member?.propertyAllowed != "Write";

  var skill = useSkill(p.skill);

  const [value, setValue] = React.useState<number | null>(p.value);

  React.useEffect(() => {
    if (value != p.value)
      setValue(p.value);
  }, [p.value, p.token, p.skill]);

  return <StarLevelQuery level={value} readOnly={readonly} skill={skill} onChange={async val => {
    var us = await Navigator.API.fetch(p.userSkill!);
    (us as any)[pr.member!.name.firstLower()] = val;
    Operations.API.executeEntity(us, UserSkillOperation.Save);
    Operations.notifySuccess();
    setValue(val);
  }} />;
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
              p.onChange(star);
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
    <span>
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
